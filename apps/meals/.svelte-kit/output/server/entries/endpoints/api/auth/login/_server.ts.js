import { json } from "@sveltejs/kit";
import { g as getEnv, a as getEmailList } from "../../../../../chunks/env.js";
import { g as getFirebaseDb } from "../../../../../chunks/firebase-rest.js";
import { g as getSessionSecret, S as SESSION_MAX_AGE_SECONDS, a as SESSION_COOKIE_NAME, c as createSessionToken } from "../../../../../chunks/session.js";
async function verifyFirebaseToken(idToken, apiKey, fetchImpl = fetch) {
  const verifyRes = await fetchImpl(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken })
    }
  );
  if (!verifyRes.ok) {
    const errorText = await verifyRes.text();
    throw new Error(`Firebase verification failed: ${verifyRes.status} - ${errorText}`);
  }
  const data = await verifyRes.json();
  const user = data.users?.[0];
  if (!user?.localId) {
    throw new Error("Firebase verification returned no user");
  }
  return {
    localId: user.localId,
    email: user.email,
    displayName: user.displayName
  };
}
async function processPendingInvites(db, email, userId) {
  const normalizedEmail = email.toLowerCase();
  const inviteId = btoa(normalizedEmail).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  try {
    const invite = await db.getDocument(
      "pending_invites",
      inviteId
    );
    if (invite && invite.status !== "accepted" && invite.familyId) {
      try {
        const familyDoc = await db.getDocument("families", invite.familyId);
        if (familyDoc) {
          const members = Array.isArray(familyDoc.members) ? familyDoc.members : [];
          if (!members.includes(userId)) {
            await db.updateDocument("families", invite.familyId, {
              members: [...members, userId]
            });
          }
        }
      } catch (famErr) {
        console.error("Failed to add user to family members list:", famErr);
      }
      try {
        await db.updateDocument("pending_invites", inviteId, {
          status: "accepted",
          acceptedBy: userId,
          acceptedAt: (/* @__PURE__ */ new Date()).toISOString()
        });
      } catch (inviteErr) {
        console.warn("Failed to update invite status:", inviteErr);
      }
      return invite.familyId;
    }
  } catch {
  }
  return null;
}
async function upsertUser(db, userId, email, name, status, familyIdToJoin) {
  const existingUser = await db.getDocument("users", userId);
  if (existingUser) {
    const updateData = {
      email: email || existingUser.email || "",
      displayName: name
    };
    if (familyIdToJoin) {
      updateData.familyId = familyIdToJoin;
      updateData.status = "approved";
    } else if (status === "approved" && (existingUser.status === "pending" || existingUser.status === "rejected")) {
      updateData.status = "approved";
    }
    await db.updateDocument("users", userId, updateData);
    return { familyId: familyIdToJoin ?? existingUser.familyId ?? null };
  }
  await db.setDocument("users", userId, {
    id: userId,
    email: email || "",
    displayName: name,
    joinedAt: (/* @__PURE__ */ new Date()).toISOString(),
    status,
    familyId: familyIdToJoin || null
  });
  return { familyId: familyIdToJoin || null };
}
async function getUserStatus(db, userId) {
  try {
    const userDoc = await db.getDocument("users", userId);
    return userDoc?.status || "pending";
  } catch {
    return "pending";
  }
}
function getAccessDeniedMessage(status) {
  if (status === "pending") return "Your access request is pending approval.";
  if (status === "rejected") return "Your access request has been denied.";
  return "You do not have access to this application.";
}
const POST = async ({ request, cookies, platform, url }) => {
  try {
    const body = await request.json().catch(() => null);
    const idToken = typeof body?.idToken === "string" ? body.idToken : "";
    if (!idToken) {
      return json({ error: "Missing ID token" }, { status: 400 });
    }
    const apiKey = getEnv(platform, "PUBLIC_FIREBASE_API_KEY");
    if (!apiKey) {
      throw new Error("Missing PUBLIC_FIREBASE_API_KEY");
    }
    let verified;
    try {
      verified = await verifyFirebaseToken(idToken, apiKey);
    } catch (err) {
      console.error("Firebase token verification failed:", err);
      return json({ error: "Invalid or expired token" }, { status: 401 });
    }
    const db = getFirebaseDb(platform);
    const { localId: userId, email, displayName } = verified;
    const name = displayName || email || "Chef";
    const allowedEmails = getEmailList(platform, "ALLOWED_EMAILS");
    const isWhitelisted = Boolean(
      allowedEmails.length > 0 && email && allowedEmails.includes(email.toLowerCase())
    );
    let status = await getUserStatus(db, userId);
    let isAllowed = false;
    if (isWhitelisted) {
      isAllowed = true;
      status = "approved";
    } else if (status === "approved") {
      isAllowed = true;
    }
    let familyIdToJoin = null;
    if (!isAllowed && email) {
      familyIdToJoin = await processPendingInvites(db, email, userId);
      if (familyIdToJoin) {
        isAllowed = true;
        status = "approved";
      }
    }
    if (!isAllowed) {
      return json(
        {
          error: "Unauthorized",
          details: getAccessDeniedMessage(status),
          code: status === "pending" ? "auth/pending" : "auth/denied"
        },
        { status: 403 }
      );
    }
    const { familyId } = await upsertUser(
      db,
      userId,
      email,
      name,
      status,
      familyIdToJoin
    );
    const secret = getSessionSecret(platform);
    if (!secret) {
      throw new Error(
        "Cannot issue a session: neither SESSION_SECRET nor FIREBASE_SERVICE_ACCOUNT is configured"
      );
    }
    const cookieOptions = {
      path: "/",
      secure: url.protocol === "https:",
      maxAge: SESSION_MAX_AGE_SECONDS,
      sameSite: "lax"
    };
    cookies.set(SESSION_COOKIE_NAME, createSessionToken(secret, { uid: userId, email, name }), {
      ...cookieOptions,
      httpOnly: true
    });
    cookies.set("site_user", userId, { ...cookieOptions, httpOnly: false });
    cookies.set("site_username", name, { ...cookieOptions, httpOnly: false });
    return json({
      user: {
        uid: userId,
        ...email ? { email } : {},
        name,
        familyId
      }
    });
  } catch (err) {
    console.error("Login error:", err);
    return json({ error: "Authentication failed" }, { status: 500 });
  }
};
export {
  POST
};
