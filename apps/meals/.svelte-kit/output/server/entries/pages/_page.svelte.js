import { f as bind_props, a as attr, d as derived, e as escape_html, g as ensure_array_like, c as stringify, i as attr_class, j as attributes, k as clsx, h as head } from "../../chunks/root.js";
import { S as SvelteSet } from "../../chunks/index-server.js";
import { v as matchesProteinFilter, x as sortProteinOptions, y as canCheckDiet, z as matchDietaryExclusions } from "../../chunks/cooking-format-core.js";
import { w as weekTitle, S as ScreenBar, A as ArtCard, a as weekLabel, h as householdStore } from "../../chunks/week-label.js";
import "@sveltejs/kit/internal";
import "../../chunks/url.js";
import "../../chunks/utils.js";
import "@sveltejs/kit/internal/server";
import "../../chunks/exports.js";
import "../../chunks/state.svelte.js";
import "firebase/auth";
import "../../chunks/client.js";
import { M as MAX_RECIPE_PHOTOS } from "../../chunks/photo-pages.js";
import { D as Dialog, I as Icon } from "../../chunks/Dialog.js";
import { S as Segmented } from "../../chunks/Segmented.js";
import { D as DietNote } from "../../chunks/DietNote.js";
import { b as base } from "../../chunks/server.js";
import { p as photos } from "../../chunks/photos.svelte.js";
import { f as formatMinutesLabel } from "../../chunks/recipe-view-model.js";
import { W as WeekSheet, s as shortDishNames } from "../../chunks/WeekSheet.js";
import { r as recipeIndexStore } from "../../chunks/recipe-index.svelte.js";
import { w as weeklyPlanStore } from "../../chunks/grocery-list.svelte.js";
const PAGE_LONGEST_SIDE = 2e3;
async function resizePhoto(file, scaleFor, quality, name = "photo.jpg") {
  if (typeof document === "undefined") return null;
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = url;
    });
    const scale = Math.min(1, scaleFor(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(
      (resolve) => canvas.toBlob(resolve, "image/jpeg", quality)
    );
    return blob && new File([blob], name, { type: "image/jpeg" });
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
const shrinkPage = (file) => resizePhoto(file, (width, height) => PAGE_LONGEST_SIDE / Math.max(width, height), 0.85);
const BULLET = /^[•◦▪‣·●○■□☐✓✔*–-]\s/;
const STEP_NUMBER = new RegExp("^\\d{1,2}(?:[.)]\\s|\\s+\\p{Lu})", "u");
const NUMBER = String.raw`[~≈]?\s*[\d¼½¾⅓⅔⅛⅜⅝⅞][\d\s/.¼½¾⅓⅔⅛⅜⅝⅞⁄–-]*`;
const STARTS_WITH_NUMBER = new RegExp(`^${NUMBER}`);
const TIME_OR_HEAT = new RegExp(`^${NUMBER}(?:°|degrees|seconds?|secs?|minutes?|mins?|hours?|hrs?|days?)`, "i");
const ONLY_AMOUNT = new RegExp(
  `^${NUMBER}(?:cups?|c|tbsp|tablespoons?|tsp|teaspoons?|oz|ounces?|lbs?|pounds?|g|grams?|kg|ml|l|cans?|cloves?|large|medium|small|pinch)?\\.?$`,
  "i"
);
const EDGE_NOTE = /(?:^|\s)(?:page\s+\d+(?:\s*(?:of|\/)\s*\d+)?|\d+\s*(?:of|\/)\s*\d+)$|^\d{1,3}$|^\d{1,2}[/.]\d{1,2}[/.]\d{2,4},?\s+\d{1,2}:\d{2}/i;
const sameRow = (a, b) => Math.abs(a.y - b.y) < 0.5 * Math.max(a.size, b.size);
function toLines(pieces) {
  const lines = [];
  let last;
  for (const piece of pieces) {
    const text = piece.text.replace(/\u00ad/g, "");
    if (!text.trim()) continue;
    const line = lines.at(-1);
    const size = Math.max(piece.size, last?.size ?? 0);
    const gap = line ? piece.x - line.right : 0;
    if (line && last && sameRow(last, piece) && gap > -0.5 * size && gap < 2 * size) {
      const isRaisedFraction = /\d$/.test(line.text) && /^\d/.test(text) && Math.abs(piece.size - last.size) > 0.1 * size;
      const hasSpace = /\s$/.test(line.text) || /^\s/.test(text);
      line.text += (!hasSpace && (gap > 0.15 * size || isRaisedFraction) ? " " : "") + text;
      line.right = Math.max(line.right, piece.x + piece.width);
      line.width = line.right - line.x;
      line.size = Math.max(line.size, piece.size);
    } else {
      lines.push({ ...piece, text, right: piece.x + piece.width });
    }
    last = piece;
  }
  return lines;
}
function repairSpacing(text, spelling) {
  const words = text.trim().split(/\s+/);
  if (!spelling || !isSpacedOut(text)) return text;
  const wanted = words.join("");
  const at = [];
  let squashed = "";
  for (let i = 0; i < spelling.length; i++) {
    if (/\s/.test(spelling[i])) continue;
    squashed += spelling[i];
    at.push(i);
  }
  const start = squashed.indexOf(wanted);
  return start < 0 ? text : spelling.slice(at[start], at[start + wanted.length - 1] + 1);
}
function isSpacedOut(text) {
  const words = text.trim().split(/\s+/);
  const short = words.filter((word) => new RegExp("^\\p{Lu}{1,2}$", "u").test(word)).length;
  return words.length >= 4 && short / words.length > 0.5;
}
function plainFractions(text) {
  return text.replace(
    /(\d+)⁄(\d+)/g,
    (_, top, bottom) => top.length > 1 && Number(top) >= Number(bottom) ? `${top.slice(0, -1)} ${top.slice(-1)}/${bottom}` : `${top}/${bottom}`
  );
}
function withoutPageNumbers(lines, height) {
  const inMargin = (line) => line.y < height * 0.07 || line.y > height * 0.93;
  const notes = lines.filter((line) => inMargin(line) && EDGE_NOTE.test(line.text.trim()));
  return lines.filter(
    (line) => !inMargin(line) || !notes.some((note) => sameRow(note, line))
  );
}
const isAmountCell = (text) => ONLY_AMOUNT.test(text.trim());
function inReadingOrder(lines) {
  const rows = [];
  for (const line of lines) {
    const row = rows.at(-1);
    const last = row?.at(-1);
    if (row && last && sameRow(last, line) && line.x > last.right) row.push(line);
    else rows.push([line]);
  }
  const joined = rows.map((row) => {
    const out = [];
    for (const line of row) {
      const before = out.at(-1);
      if (before && (isAmountCell(before.text) || isAmountCell(line.text))) {
        before.text = `${before.text.trimEnd()} ${line.text.trimStart()}`;
        before.right = line.right;
        before.width = before.right - before.x;
      } else out.push({ ...line });
    }
    return out;
  });
  return splitColumns(joined).flat();
}
function splitColumns(rows) {
  const start = rows.findIndex((row) => row.length > 1);
  if (start < 0) return rows;
  let from = rows[start][0].right;
  let to = rows[start][1].x;
  let end = start;
  let split = 0;
  for (; end < rows.length; end++) {
    const row = rows[end];
    const left = row.filter((line) => line.right <= to - 1);
    const right = row.filter((line) => line.x >= from + 1);
    if (left.length + right.length !== row.length || left.length && right[0] === left[0]) break;
    const nextFrom = Math.max(from, ...left.map((line) => line.right));
    const nextTo = Math.min(to, ...right.map((line) => line.x));
    if (nextTo - nextFrom < row[0].size) break;
    from = nextFrom;
    to = nextTo;
    if (left.length && right.length) split++;
  }
  if (split < 2) {
    return [...rows.slice(0, start + 1), ...splitColumns(rows.slice(start + 1))];
  }
  const block = rows.slice(start, end);
  const side = (keep) => splitColumns(block.map((row) => row.filter(keep)).filter((row) => row.length > 0));
  return [
    ...rows.slice(0, start),
    ...side((line) => line.right <= from),
    ...side((line) => line.x >= to),
    ...splitColumns(rows.slice(end))
  ];
}
const isCapitals = (text) => new RegExp("\\p{Lu}{3}", "u").test(text) && !new RegExp("\\p{Ll}", "u").test(text);
const isBelow = (above, line) => line.y > above.y && line.y - above.y <= 3 * Math.max(above.size, line.size) && Math.abs(line.x - above.x) <= 3 * above.size;
const isTight = (above, line) => isBelow(above, line) && line.y - above.y <= 1.8 * Math.max(above.size, line.size) && Math.abs(above.size - line.size) <= 0.1 * line.size;
function columnEnd(lines, index) {
  let end = lines[index].right;
  for (let i = index; i > 0 && isTight(lines[i - 1], lines[i]); i--) {
    end = Math.max(end, lines[i - 1].right);
  }
  for (let i = index; i + 1 < lines.length && isTight(lines[i], lines[i + 1]); i++) {
    end = Math.max(end, lines[i + 1].right);
  }
  return end;
}
function isWrapped(lines, index) {
  const above = lines[index - 1];
  const line = lines[index];
  const text = line.text.trim();
  if (!isTight(above, line)) return false;
  if (isCapitals(above.text) !== isCapitals(text)) return false;
  if (BULLET.test(text) || STEP_NUMBER.test(text)) return false;
  if (STARTS_WITH_NUMBER.test(text) && !TIME_OR_HEAT.test(text)) return false;
  const firstWord = text.split(/\s/)[0].length / text.length * line.width;
  return above.right + 0.75 * line.size + firstWord > columnEnd(lines, index);
}
function toText(lines, bodySize) {
  let out = "";
  lines.forEach((line, index) => {
    const text = plainFractions(line.text).replace(/\s+/g, " ").trim();
    const above = lines[index - 1];
    if (!above) out = text;
    else if (isWrapped(lines, index)) out += (new RegExp("\\p{L}-$", "u").test(out) ? "" : " ") + text;
    else {
      const isHeading = isCapitals(text) || line.size > 1.15 * bodySize;
      const isNewPart = !isBelow(above, line) || line.y - above.y > 2.6 * line.size;
      out += (isHeading || isNewPart ? "\n\n" : "\n") + text;
    }
  });
  return out;
}
function commonSize(lines) {
  const letters = /* @__PURE__ */ new Map();
  for (const line of lines) {
    const size = Math.round(line.size);
    letters.set(size, (letters.get(size) ?? 0) + line.text.length);
  }
  return [...letters].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
}
function findTitle(lines, bodySize) {
  const named = lines.filter((line) => new RegExp("\\p{L}{3}", "u").test(line.text));
  const largest = Math.max(0, ...named.map((line) => line.size));
  if (largest < 1.25 * bodySize) return void 0;
  const first = named.findIndex((line) => line.size > 0.95 * largest);
  const words = [named[first]];
  for (const line of named.slice(first + 1)) {
    if (line.size <= 0.95 * largest || line.y - words.at(-1).y > 1.8 * largest) break;
    words.push(line);
  }
  return words.map((line) => line.text.trim()).join(" ").replace(/\s+/g, " ").slice(0, 300);
}
function layoutPdfText(pages) {
  const all = pages.map(
    (page) => inReadingOrder(
      withoutPageNumbers(
        toLines(page.pieces).map((line) => ({
          ...line,
          text: repairSpacing(line.text, page.spelling)
        })),
        page.height
      )
    )
  );
  const bodySize = commonSize(all.flat());
  const title = findTitle(all[0] ?? [], bodySize);
  return {
    ...title ? { title } : {},
    text: all.map((lines) => toText(lines, bodySize)).filter(Boolean).join("\n\n")
  };
}
const MAX_PDF_MB = 25;
const MAX_PDF_PAGES = 20;
const MAX_TEXT_CHARS = 1e5;
class PdfProblem extends Error {
}
async function loadPdfJs() {
  throw new Error("PDFs are read in the browser");
}
const megabytes = (bytes) => Math.round(bytes / (1024 * 1024));
async function readPdf(file, load2 = loadPdfJs) {
  if (file.size > MAX_PDF_MB * 1024 * 1024) {
    throw new PdfProblem(
      `This PDF is too big (${megabytes(file.size)} MB). Choose one under ${MAX_PDF_MB} MB.`
    );
  }
  let data;
  try {
    data = new Uint8Array(await file.arrayBuffer());
  } catch {
    throw new PdfProblem("Your phone couldn't open this file. Download it first, then choose it again.");
  }
  if (!new TextDecoder("latin1").decode(data.subarray(0, 1024)).includes("%PDF-")) {
    throw new PdfProblem("This file isn't a PDF. Choose one that ends in .pdf.");
  }
  let loaded;
  try {
    loaded = await load2();
  } catch {
    throw new PdfProblem("The PDF reader didn't load. Check your connection and try again.");
  }
  const { pdfjs, port } = loaded;
  const worker = port ? new pdfjs.PDFWorker({ port }) : void 0;
  const task = pdfjs.getDocument({
    data,
    ...worker ? { worker } : {},
    disableFontFace: true,
    useSystemFonts: false,
    verbosity: 0
  });
  try {
    return await readPages(pdfjs, await task.promise);
  } catch (err) {
    if (err instanceof PdfProblem) throw err;
    if (err instanceof Error && err.name === "PasswordException") {
      throw new PdfProblem(
        "This PDF is locked with a password. Save a copy without the password, then choose that one."
      );
    }
    console.warn("[read-pdf] Could not read the PDF:", err);
    throw new PdfProblem("This PDF is damaged and can't be read. Download it again, then try once more.");
  } finally {
    await task.destroy().catch(() => {
    });
    worker?.destroy();
    port?.terminate();
  }
}
async function readPages(pdfjs, pdf) {
  if (pdf.numPages > MAX_PDF_PAGES) {
    throw new PdfProblem(
      `This PDF has ${pdf.numPages} pages. Choose one with a single recipe, up to ${MAX_PDF_PAGES} pages.`
    );
  }
  const pages = [];
  const picturePages = [];
  for (let number = 1; number <= pdf.numPages; number++) {
    const page = await pdf.getPage(number);
    const view = page.getViewport({ scale: 1 });
    const { items } = await page.getTextContent();
    const pieces = [];
    for (const item of items) {
      if (!("str" in item)) continue;
      const [, , c, d, x, y] = pdfjs.Util.transform(view.transform, item.transform);
      pieces.push({ text: item.str, x, y, width: item.width, size: Math.hypot(c, d) });
    }
    const hasWords = countLetters(pieces) >= 20;
    let spelling;
    if (!hasWords || pieces.some((piece) => isSpacedOut(piece.text))) {
      const { fnArray, argsArray } = await page.getOperatorList();
      const pictures = [
        pdfjs.OPS.paintImageXObject,
        pdfjs.OPS.paintInlineImageXObject,
        pdfjs.OPS.paintImageMaskXObject
      ];
      if (!hasWords && fnArray.some((fn) => pictures.includes(fn))) picturePages.push(number);
      spelling = fnArray.flatMap((fn, i) => fn === pdfjs.OPS.showText ? argsArray[i][0] : []).map((glyph) => glyph?.unicode ?? "").join("");
    }
    pages.push({ pieces, height: view.height, spelling });
    page.cleanup();
  }
  if (countLetters(pages.flatMap((page) => page.pieces)) < 20) {
    throw new PdfProblem(
      "This PDF is a picture of a recipe, so it has no words to copy. Add it under Photo instead, from a screenshot or a photo of the page."
    );
  }
  const { title, text } = layoutPdfText(pages);
  if (text.length > MAX_TEXT_CHARS) {
    throw new PdfProblem("This PDF is too long. Choose one with a single recipe.");
  }
  return { ...title ? { title } : {}, text, picturePages };
}
function countLetters(pieces) {
  const text = pieces.map((piece) => piece.text).join("");
  const letters = text.match(new RegExp("\\p{L}", "gu"))?.length ?? 0;
  const unreadable = text.match(/[\p{Co}\p{Cc}\ufffd]/gu)?.length ?? 0;
  return unreadable > letters ? 0 : letters;
}
function CaptureDialog($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { open = false } = $$props;
    const ways = [
      { value: "link", label: "Link" },
      { value: "pdf", label: "PDF" },
      { value: "photo", label: "Photo" },
      { value: "paste", label: "Paste" },
      { value: "type", label: "Type" }
    ];
    let way = "link";
    let moreOpen = false;
    let submitting = false;
    let errorMessage = null;
    let urlInput = "";
    let pdfDraft = null;
    let pdfFileName = "";
    let pdfReading = false;
    let pagePhotos = [];
    let photoDraft = null;
    let photosOpening = false;
    let photosReading = false;
    let lastPhotoId = 0;
    let pdfPick = 0;
    let textTitle = "";
    let textSourceLabel = "";
    let pastedText = "";
    let manualTitle = "";
    let manualIngredientsText = "";
    let manualStepsText = "";
    const photosBusy = derived(() => photosOpening || photosReading);
    const ready = derived(() => ({
      link: urlInput.trim(),
      pdf: !pdfReading && pdfDraft?.text.trim(),
      photo: !photosOpening && !photosReading && (photoDraft ? photoDraft.text.trim() : pagePhotos.length > 0),
      paste: pastedText.trim(),
      type: manualTitle.trim()
    })[way]);
    function forgetPdf() {
      pdfPick++;
      pdfReading = false;
      pdfFileName = "";
      pdfDraft = null;
    }
    function forgetPhotoWords() {
      photosReading = false;
      photoDraft = null;
    }
    async function choosePdf(event) {
      const input = event.currentTarget;
      const file = input.files?.[0];
      if (!file) return;
      forgetPdf();
      const pick = pdfPick;
      errorMessage = null;
      pdfReading = true;
      try {
        const { title = "", text, picturePages } = await readPdf(file);
        if (pick !== pdfPick) return;
        pdfFileName = file.name;
        pdfDraft = {
          title,
          text,
          sourceLabel: "",
          notes: picturePages.map((page) => `Page ${page} is a picture, so its words are missing. You can type them in below.`)
        };
      } catch (err) {
        if (pick !== pdfPick || way !== "pdf") return;
        errorMessage = err instanceof PdfProblem ? err.message : "This PDF can't be read. Please try another one.";
      } finally {
        if (pick === pdfPick) pdfReading = false;
        input.value = "";
      }
    }
    async function addPhotos(event) {
      const input = event.currentTarget;
      const files = [...input.files ?? []];
      if (files.length === 0) return;
      errorMessage = null;
      forgetPhotoWords();
      photosOpening = true;
      try {
        const room = MAX_RECIPE_PHOTOS - pagePhotos.length;
        let unopened = 0;
        for (const file of files.slice(0, room)) {
          const page = await shrinkPage(file);
          if (page) pagePhotos.push({
            id: ++lastPhotoId,
            file: page,
            url: URL.createObjectURL(page)
          });
          else unopened++;
        }
        if (unopened > 0) {
          errorMessage = `${unopened === 1 ? "One photo can't" : `${unopened} photos can't`} be opened here. Choose a JPG or PNG.`;
        } else if (files.length > room) {
          errorMessage = `One recipe can have up to ${MAX_RECIPE_PHOTOS} photos, so only the first ones were added.`;
        }
      } finally {
        photosOpening = false;
        input.value = "";
      }
    }
    function button($$renderer3) {
      $$renderer3.push(`<button type="submit" form="add-recipe" class="btn-main w-full"${attr("disabled", !ready(), true)}>`);
      if (way === "link") {
        $$renderer3.push(`<!--[0-->${escape_html("Get the recipe")}`);
      } else if (way === "photo" && !photoDraft) {
        $$renderer3.push(`<!--[1-->${escape_html(photosReading ? "Reading…" : pagePhotos.length > 1 ? `Read the ${pagePhotos.length} photos` : "Read the photo")}`);
      } else {
        $$renderer3.push(`<!--[-1-->${escape_html("Save the recipe")}`);
      }
      $$renderer3.push(`<!--]--></button>`);
    }
    function filePicker($$renderer3, label, busy, input) {
      $$renderer3.push(`<label${attr_class(clsx([
        "btn-second w-full cursor-pointer text-center focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-edge",
        { "opacity-60": busy }
      ]))}>${escape_html(label)} <input${attributes(
        {
          type: "file",
          class: "sr-only",
          disabled: busy || submitting,
          ...input
        },
        void 0,
        void 0,
        void 0,
        4
      )}/></label>`);
    }
    function lookOver($$renderer3, draft, label) {
      if (draft.notes.length > 0) {
        $$renderer3.push(`<!--[0--><div class="alert-box space-y-1.5"><!--[-->`);
        const each_array = ensure_array_like(draft.notes);
        for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
          let note = each_array[$$index];
          $$renderer3.push(`<p>${escape_html(note)}</p>`);
        }
        $$renderer3.push(`<!--]--></div>`);
      } else {
        $$renderer3.push("<!--[-1-->");
      }
      $$renderer3.push(`<!--]--> <div><label for="add-draft-name" class="field-label">Name</label> <input id="add-draft-name" type="text" maxlength="300"${attr("value", draft.title)} placeholder="The first line, if you leave this empty" class="field"/></div> <div><label for="add-draft-text" class="field-label">${escape_html(label)}</label> <textarea id="add-draft-text" rows="11" class="field">`);
      const $$body = escape_html(draft.text);
      if ($$body) {
        $$renderer3.push(`${$$body}`);
      }
      $$renderer3.push(`</textarea> <p class="mt-2.5 text-[16px] leading-snug text-muted">${escape_html(way === "photo" ? "Check the amounts against your photo. Small fractions like ¼ and ¾ are easy to misread." : "Fix anything you like before you save. It's kept as the original, and the recipe is put in your format.")}</p></div> <div><label for="add-draft-source" class="field-label">Where it's from</label> <input id="add-draft-source" type="text" maxlength="200"${attr("value", draft.sourceLabel)} placeholder="Grandma's cookbook" class="field"/></div>`);
    }
    let $$settled = true;
    let $$inner_renderer;
    function $$render_inner($$renderer3) {
      Dialog($$renderer3, {
        title: "Add a recipe",
        footer: button,
        get open() {
          return open;
        },
        set open($$value) {
          open = $$value;
          $$settled = false;
        },
        children: ($$renderer4) => {
          $$renderer4.push(`<form id="add-recipe" novalidate="" class="space-y-5">`);
          Segmented($$renderer4, {
            label: "How to add it",
            options: ways,
            value: way,
            onchoose: (next) => {
              way = next;
              errorMessage = null;
            }
          });
          $$renderer4.push(`<!----> `);
          if (errorMessage) {
            $$renderer4.push(`<!--[0--><p role="alert" class="alert-box">${escape_html(errorMessage)}</p>`);
          } else {
            $$renderer4.push("<!--[-1-->");
          }
          $$renderer4.push(`<!--]--> `);
          if (way === "link") {
            $$renderer4.push(`<!--[0--><div><label for="add-link" class="field-label">Web address of the recipe</label> <input id="add-link" type="url" inputmode="url" autocomplete="off"${attr("value", urlInput)} placeholder="https://" class="field"/> <p class="mt-2.5 text-[16px] leading-snug text-muted">It's saved right away, then put in your format. The original stays one tap away.</p></div>`);
          } else if (way === "pdf") {
            $$renderer4.push(`<!--[1--><div>`);
            filePicker(
              $$renderer4,
              pdfReading ? "Reading the PDF…" : pdfDraft ? "Choose another PDF" : "Choose a PDF",
              pdfReading,
              { accept: "application/pdf,.pdf", onchange: choosePdf }
            );
            $$renderer4.push(`<!----> <p role="status" class="mt-2.5 break-words text-[16px] leading-snug text-muted">`);
            if (pdfDraft) {
              $$renderer4.push(`<!--[0-->${escape_html(pdfFileName)}`);
            } else if (!pdfReading) {
              $$renderer4.push(`<!--[1-->Its words are kept as the original, and the recipe is put in your format.`);
            } else {
              $$renderer4.push("<!--[-1-->");
            }
            $$renderer4.push(`<!--]--></p></div> `);
            if (pdfDraft) {
              $$renderer4.push("<!--[0-->");
              lookOver($$renderer4, pdfDraft, "What the PDF says");
            } else {
              $$renderer4.push("<!--[-1-->");
            }
            $$renderer4.push(`<!--]-->`);
          } else if (way === "photo") {
            $$renderer4.push(`<!--[2--><div>`);
            if (pagePhotos.length > 0) {
              $$renderer4.push(`<!--[0--><ol class="mb-4 grid grid-cols-3 gap-3 min-[480px]:grid-cols-4"><!--[-->`);
              const each_array_1 = ensure_array_like(pagePhotos);
              for (let index = 0, $$length = each_array_1.length; index < $$length; index++) {
                let photo = each_array_1[index];
                $$renderer4.push(`<li class="relative"><img${attr("src", photo.url)}${attr("alt", `Page ${stringify(index + 1)}`)} class="aspect-[3/4] w-full rounded-xl border-[1.5px] border-edge bg-soft object-cover"/> <span aria-hidden="true" class="absolute bottom-1.5 left-1.5 min-w-7 rounded-full bg-select px-2 text-center text-[16px] font-bold leading-7 text-on-select">${escape_html(index + 1)}</span> <button type="button"${attr("aria-label", `Remove page ${stringify(index + 1)}`)}${attr("disabled", photosReading || submitting, true)} class="absolute right-0 top-0 inline-flex h-11 w-11 items-center justify-center focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-edge"><span class="inline-flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-edge bg-card text-heading">`);
                Icon($$renderer4, { name: "close", class: "h-4 w-4" });
                $$renderer4.push(`<!----></span></button></li>`);
              }
              $$renderer4.push(`<!--]--></ol>`);
            } else {
              $$renderer4.push("<!--[-1-->");
            }
            $$renderer4.push(`<!--]--> `);
            if (pagePhotos.length < MAX_RECIPE_PHOTOS) {
              $$renderer4.push(`<!--[0--><div class="grid grid-cols-2 gap-3">`);
              filePicker($$renderer4, pagePhotos.length > 0 ? "Take another" : "Take a photo", photosBusy(), {
                accept: "image/*",
                capture: "environment",
                onchange: addPhotos
              });
              $$renderer4.push(`<!----> `);
              filePicker($$renderer4, pagePhotos.length > 0 ? "Choose more" : "Choose photos", photosBusy(), { accept: "image/*", multiple: true, onchange: addPhotos });
              $$renderer4.push(`<!----></div>`);
            } else {
              $$renderer4.push("<!--[-1-->");
            }
            $$renderer4.push(`<!--]--> <p role="status" class="mt-2.5 text-[16px] leading-snug text-muted">`);
            if (photosReading) {
              $$renderer4.push(`<!--[0-->Reading the recipe. This can take half a minute.`);
            } else if (photosOpening) {
              $$renderer4.push(`<!--[1-->Opening…`);
            } else if (!photoDraft) {
              $$renderer4.push(`<!--[2-->${escape_html(pagePhotos.length === 0 ? "Take one of each page. The photos are kept with the recipe." : "Does the recipe go on? Add its next page before you read it.")}`);
            } else {
              $$renderer4.push("<!--[-1-->");
            }
            $$renderer4.push(`<!--]--></p></div> `);
            if (photoDraft) {
              $$renderer4.push("<!--[0-->");
              lookOver($$renderer4, photoDraft, pagePhotos.length > 1 ? "What the photos say" : "What the photo says");
            } else {
              $$renderer4.push("<!--[-1-->");
            }
            $$renderer4.push(`<!--]-->`);
          } else if (way === "paste") {
            $$renderer4.push(`<!--[3--><div><label for="add-text" class="field-label">The whole recipe</label> <textarea id="add-text" rows="9" placeholder="Paste the ingredients and the steps" class="field">`);
            const $$body_1 = escape_html(pastedText);
            if ($$body_1) {
              $$renderer4.push(`${$$body_1}`);
            }
            $$renderer4.push(`</textarea> <p class="mt-2.5 text-[16px] leading-snug text-muted">Your words are kept as the original, and the recipe is put in your format.</p></div> <div><label for="add-text-name" class="field-label">Name</label> <input id="add-text-name" type="text" maxlength="300"${attr("value", textTitle)} placeholder="The first line, if you leave this empty" class="field"/></div> <div><label for="add-text-source" class="field-label">Where it's from</label> <input id="add-text-source" type="text" maxlength="200"${attr("value", textSourceLabel)} placeholder="Grandma's card" class="field"/></div>`);
          } else {
            $$renderer4.push(`<!--[-1--><div><label for="add-name" class="field-label">Name</label> <input id="add-name" type="text" maxlength="300"${attr("value", manualTitle)} class="field"/></div> <div><label for="add-ingredients" class="field-label">Ingredients, one on each line</label> <textarea id="add-ingredients" rows="5" placeholder="1 lb chicken thighs
1 yellow onion, sliced" class="field">`);
            const $$body_2 = escape_html(manualIngredientsText);
            if ($$body_2) {
              $$renderer4.push(`${$$body_2}`);
            }
            $$renderer4.push(`</textarea></div> <div><label for="add-steps" class="field-label">Steps, one on each line</label> <textarea id="add-steps" rows="5" placeholder="Warm 2 tbsp olive oil in a skillet.
Brown the chicken, about 5 minutes a side." class="field">`);
            const $$body_3 = escape_html(manualStepsText);
            if ($$body_3) {
              $$renderer4.push(`${$$body_3}`);
            }
            $$renderer4.push(`</textarea></div> <div class="border-t border-gold"><button type="button"${attr("aria-expanded", moreOpen)} class="flex min-h-[52px] w-full items-center justify-between text-left font-serif text-[21px] font-semibold text-heading focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge">Times and other details `);
            Icon($$renderer4, { name: "down", class: "h-5 w-5" });
            $$renderer4.push(`<!----></button> `);
            {
              $$renderer4.push("<!--[-1-->");
            }
            $$renderer4.push(`<!--]--></div>`);
          }
          $$renderer4.push(`<!--]--></form>`);
        },
        $$slots: { default: true }
      });
    }
    do {
      $$settled = true;
      $$inner_renderer = $$renderer2.copy();
      $$render_inner($$inner_renderer);
    } while (!$$settled);
    $$renderer2.subsume($$inner_renderer);
    bind_props($$props, { open });
  });
}
const QUICK_FILTERS = [
  { kind: "time", value: "20" },
  { kind: "main", value: "Chicken" },
  { kind: "main", value: "Fish" },
  { kind: "main", value: "Seafood" },
  { kind: "main", value: "Beef" },
  { kind: "main", value: "Vegetarian" },
  { kind: "tag", value: "Kid-Friendly" }
];
const TIME_LIMITS = ["20", "35", "60"];
const NO_PICKS = { search: "", filters: [], hideAvoided: false };
const filterId = (filter) => `${filter.kind}:${filter.value.toLowerCase()}`;
function filterLabel(filter) {
  if (filter.kind !== "time") return filter.value;
  return filter.value === "60" ? "1 hour or less" : `${filter.value} min or less`;
}
function isPicked(picks2, filter) {
  return picks2.filters.some((pick) => filterId(pick) === filterId(filter));
}
function hasPicks(picks2) {
  return picks2.search.trim() !== "" || picks2.filters.length > 0 || picks2.hideAvoided;
}
const sameWord = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
function fits(entry, filter) {
  switch (filter.kind) {
    case "time": {
      const minutes = entry.activeMinutes ?? entry.totalMinutes;
      return typeof minutes === "number" && minutes <= Number(filter.value);
    }
    case "main":
      return matchesProteinFilter(entry.protein, filter.value);
    case "tag":
      return entry.tags.some((tag) => sameWord(tag, filter.value));
    case "pan":
      return entry.equipment.some((pan) => sameWord(pan, filter.value));
  }
}
function fitsFilters(entry, picks2, isAvoided = () => false) {
  if (picks2.hideAvoided && isAvoided(entry)) return false;
  for (const kind of ["time", "main", "tag", "pan"]) {
    const wanted = picks2.filters.filter((filter) => filter.kind === kind);
    if (wanted.length === 0) continue;
    const matched = kind === "main" || kind === "pan" ? wanted.some((filter) => fits(entry, filter)) : wanted.every((filter) => fits(entry, filter));
    if (!matched) return false;
  }
  return true;
}
function countForMain(entries, picks2, main, isAvoided) {
  const asked = {
    ...picks2,
    filters: [...picks2.filters.filter((filter) => filter.kind !== "main"), main]
  };
  return entries.filter((entry) => fitsFilters(entry, asked, isAvoided)).length;
}
function listFilters(entries) {
  const byUse = (kind, lists) => {
    const uses = /* @__PURE__ */ new Map();
    for (const value of lists.flat()) {
      const key = value.trim().toLowerCase();
      if (!key) continue;
      const seen = uses.get(key);
      if (seen) seen.count += 1;
      else uses.set(key, { value: value.trim(), count: 1 });
    }
    return [...uses.values()].sort((a, b) => b.count - a.count || a.value.localeCompare(b.value)).map(({ value }) => ({ kind, value }));
  };
  return {
    main: sortProteinOptions(entries.map((entry) => entry.protein)).map((value) => ({
      kind: "main",
      value
    })),
    tag: byUse(
      "tag",
      entries.map((entry) => entry.tags)
    ),
    pan: byUse(
      "pan",
      entries.map((entry) => entry.equipment)
    )
  };
}
function quickRow(picks2, available) {
  const quick = QUICK_FILTERS.flatMap((filter) => {
    if (filter.kind === "time") return [filter];
    return available[filter.kind].filter((other) => filterId(other) === filterId(filter));
  });
  const row = /* @__PURE__ */ new Map();
  for (const filter of [...picks2.filters, ...quick, ...available.main]) {
    if (!row.has(filterId(filter))) row.set(filterId(filter), filter);
  }
  return [...row.values()];
}
function readPicks(raw) {
  try {
    const saved = JSON.parse(raw ?? "");
    const kinds = ["time", "main", "tag", "pan"];
    return {
      search: typeof saved.search === "string" ? saved.search : "",
      filters: (Array.isArray(saved.filters) ? saved.filters : []).filter((filter) => kinds.includes(filter?.kind) && typeof filter.value === "string").map(({ kind, value }) => ({ kind, value })),
      hideAvoided: saved.hideAvoided === true
    };
  } catch {
    return NO_PICKS;
  }
}
const KEY$1 = "our-table:filters";
function load$1() {
  try {
    return readPicks(sessionStorage.getItem(KEY$1));
  } catch {
    return NO_PICKS;
  }
}
let picks = load$1();
const filterPicks = {
  get current() {
    return picks;
  }
};
function FiltersDialog($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let {
      open = false,
      entries,
      found,
      isAvoided,
      avoidsFoods,
      count,
      onclose
    } = $$props;
    const SHOWN_AT_FIRST = 12;
    const picks2 = derived(() => filterPicks.current);
    const available = derived(() => listFilters(entries));
    const times = TIME_LIMITS.map((value) => ({ kind: "time", value }));
    let showAll = {};
    const parts = derived(() => [
      { title: "Hands-on time", all: times },
      { title: "Main ingredient", all: available().main },
      { title: "Good for", all: available().tag },
      { title: "Pan", all: available().pan }
    ].filter((part) => part.all.length > 0).map((part) => ({
      ...part,
      shown: showAll[part.title] ? part.all : part.all.filter((filter, index) => index < SHOWN_AT_FIRST || isPicked(picks2(), filter))
    })));
    let $$settled = true;
    let $$inner_renderer;
    function $$render_inner($$renderer3) {
      {
        let right = function($$renderer4) {
          if (hasPicks(picks2())) {
            $$renderer4.push(`<!--[0--><button type="button" class="bar-button">Clear</button>`);
          } else {
            $$renderer4.push("<!--[-1-->");
          }
          $$renderer4.push(`<!--]-->`);
        }, footer = function($$renderer4) {
          $$renderer4.push(`<button type="button" class="btn-main w-full">Show ${escape_html(count)} ${escape_html(count === 1 ? "recipe" : "recipes")}</button>`);
        };
        Dialog($$renderer3, {
          title: "Filters",
          onclose,
          get open() {
            return open;
          },
          set open($$value) {
            open = $$value;
            $$settled = false;
          },
          right,
          footer,
          children: ($$renderer4) => {
            $$renderer4.push(`<div class="space-y-6"><!--[-->`);
            const each_array = ensure_array_like(parts());
            for (let $$index_1 = 0, $$length = each_array.length; $$index_1 < $$length; $$index_1++) {
              let part = each_array[$$index_1];
              $$renderer4.push(`<section${attr("aria-label", part.title)}><h2 class="part-title mb-2.5">${escape_html(part.title)}</h2> <div class="flex flex-wrap gap-2"><!--[-->`);
              const each_array_1 = ensure_array_like(part.shown);
              for (let $$index = 0, $$length2 = each_array_1.length; $$index < $$length2; $$index++) {
                let filter = each_array_1[$$index];
                $$renderer4.push(`<button type="button" class="chip"${attr("aria-pressed", isPicked(picks2(), filter))}>${escape_html(filterLabel(filter))} `);
                if (filter.kind === "main") {
                  $$renderer4.push(`<!--[0--><span class="ml-1.5 text-[15px] font-normal">${escape_html(countForMain(found, picks2(), filter, isAvoided))}</span>`);
                } else {
                  $$renderer4.push("<!--[-1-->");
                }
                $$renderer4.push(`<!--]--></button>`);
              }
              $$renderer4.push(`<!--]--></div> `);
              if (part.shown.length < part.all.length) {
                $$renderer4.push(`<!--[0--><button type="button" class="text-link mt-1.5">Show all ${escape_html(part.all.length)}</button>`);
              } else {
                $$renderer4.push("<!--[-1-->");
              }
              $$renderer4.push(`<!--]--></section>`);
            }
            $$renderer4.push(`<!--]--> `);
            if (avoidsFoods) {
              $$renderer4.push(`<!--[0--><section aria-label="Foods we avoid"><h2 class="part-title mb-2.5">Foods we avoid</h2> <button type="button" class="chip"${attr("aria-pressed", picks2().hideAvoided)}>Hide recipes with them</button></section>`);
            } else {
              $$renderer4.push("<!--[-1-->");
            }
            $$renderer4.push(`<!--]--></div>`);
          },
          $$slots: { right: true, footer: true, default: true }
        });
      }
    }
    do {
      $$settled = true;
      $$inner_renderer = $$renderer2.copy();
      $$render_inner($$inner_renderer);
    } while (!$$settled);
    $$renderer2.subsume($$inner_renderer);
    bind_props($$props, { open });
  });
}
const FORMATTING_MAX_MS = 5 * 6e4;
function listFormatStatus(entry, nowMs = Date.now()) {
  if (entry.normalizationStatus !== "pending" && entry.normalizationStatus !== "processing") {
    return null;
  }
  const updatedAt = Date.parse(entry.updatedAt ?? "");
  return Number.isFinite(updatedAt) && nowMs - updatedAt < FORMATTING_MAX_MS ? "formatting" : "waiting";
}
function RecipeRow($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let {
      entry,
      planned,
      week,
      busy = false,
      avoided = [],
      dietNotChecked = false,
      why = []
    } = $$props;
    const photo = derived(() => photos.pick(entry.thumbUrl, entry.imageUrl));
    const time = derived(() => {
      const handsOn = formatMinutesLabel(entry.activeMinutes);
      if (handsOn) return `${handsOn} hands-on`;
      const total = formatMinutesLabel(entry.totalMinutes);
      return total ? `${total} in all` : "";
    });
    const formatStatus = derived(() => listFormatStatus(entry));
    $$renderer2.push(`<article class="flex items-center gap-3 border-b border-gold py-[11px]"><a${attr("href", `${stringify(base)}/recipes/${stringify(entry.id)}`)} class="flex min-h-[48px] min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge">`);
    if (photo()) {
      $$renderer2.push(`<!--[0--><img${attr("src", photo())} alt="" width="60" height="60" loading="lazy" decoding="async" class="h-[60px] w-[60px] shrink-0 rounded-xl bg-soft object-cover" onerror="this.__e=event"/>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--> <div class="min-w-0 flex-1"><h2 class="break-words text-[20px] font-semibold leading-[1.18]">${escape_html(entry.title)}</h2> <p class="mt-[3px] text-[15.5px] leading-snug text-muted">${escape_html(entry.protein ? `${entry.protein}${time() ? " · " : ""}` : "")}<span class="whitespace-nowrap">${escape_html(time() || (entry.protein ? "" : "No time saved"))}</span></p> `);
    if (why.length > 0) {
      $$renderer2.push(`<!--[0--><p class="break-words text-[15.5px] leading-snug text-muted"><!--[-->`);
      const each_array = ensure_array_like(why);
      for (let index = 0, $$length = each_array.length; index < $$length; index++) {
        let { text, strong } = each_array[index];
        if (strong) {
          $$renderer2.push(`<!--[0--><strong class="font-bold text-heading">${escape_html(text)}</strong>`);
        } else {
          $$renderer2.push(`<!--[-1-->${escape_html(text)}`);
        }
        $$renderer2.push(`<!--]-->`);
      }
      $$renderer2.push(`<!--]--></p>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--> `);
    if (formatStatus()) {
      $$renderer2.push(`<!--[0--><p class="text-[15.5px] leading-snug text-muted">${escape_html(formatStatus() === "formatting" ? "Being put in your format…" : "Not in your format yet")}</p>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--> `);
    if (avoided.length > 0) {
      $$renderer2.push(`<!--[0--><p class="mt-1 inline-block rounded-lg bg-warn px-2 py-0.5 text-[15px] font-semibold leading-snug text-ink">Contains ${escape_html(avoided.join(", "))}</p>`);
    } else if (dietNotChecked) {
      $$renderer2.push(`<!--[1--><p class="text-[15.5px] leading-snug text-muted">Not checked for foods you avoid</p>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--></div></a> <button type="button"${attr("disabled", busy, true)}${attr("aria-pressed", planned)}${attr("aria-label", planned ? `Take ${entry.title} off ${week}` : `Add ${entry.title} to ${week}`)}${attr_class(`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge disabled:opacity-50 ${planned ? "border-select bg-select text-on-select" : "border-heading text-heading hover:bg-soft"}`)}>`);
    Icon($$renderer2, { name: planned ? "check" : "plus" });
    $$renderer2.push(`<!----></button></article>`);
  });
}
function SearchBox($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { value, recent } = $$props;
    let open = false;
    const showRecent = derived(() => open);
    $$renderer2.push(`<div class="relative min-w-0 flex-1"><label for="recipe-search" class="sr-only">Search recipes by name or ingredient</label> <input id="recipe-search" type="search" enterkeyhint="search" autocomplete="off" placeholder="Search recipes"${attr("value", value)} class="field pr-11 [&amp;::-webkit-search-cancel-button]:hidden"/> `);
    if (value) {
      $$renderer2.push(`<!--[0--><button type="button" aria-label="Clear the search" class="absolute right-0.5 top-0.5 inline-flex h-11 w-11 items-center justify-center rounded-xl text-heading focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-edge">`);
      Icon($$renderer2, { name: "close", class: "h-5 w-5" });
      $$renderer2.push(`<!----></button>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--> `);
    if (showRecent()) {
      $$renderer2.push(`<!--[0--><div role="group" aria-label="Recent searches" class="absolute inset-x-0 top-[calc(100%+6px)] z-20 rounded-[14px] border-[1.5px] border-edge bg-card px-3.5 shadow-lg"><div class="flex items-center justify-between gap-3"><h2 class="part-title">Recent searches</h2> <button type="button" class="text-link">Clear</button></div> <ul><!--[-->`);
      const each_array = ensure_array_like(recent);
      for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
        let search = each_array[$$index];
        $$renderer2.push(`<li class="border-t border-gold"><button type="button" class="block min-h-[48px] w-full truncate text-left text-[17px] text-ink focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-edge">${escape_html(search)}</button></li>`);
      }
      $$renderer2.push(`<!--]--></ul></div>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--></div>`);
  });
}
function WeekStrip($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let choosingWeek = false;
    const week = derived(() => weekTitle(weeklyPlanStore.weekStartDate));
    const titles = derived(() => weeklyPlanStore.meals.map((meal) => recipeIndexStore.entriesById[meal.recipeId]?.title ?? "a recipe"));
    const names = derived(() => titles().map(shortDishNames(titles())).join(", "));
    const headline = derived(() => {
      if (weeklyPlanStore.loading) return week();
      if (titles().length === 0) return `${week()}: nothing yet`;
      return `${week()}: ${titles().length} ${titles().length === 1 ? "dinner" : "dinners"}`;
    });
    let $$settled = true;
    let $$inner_renderer;
    function $$render_inner($$renderer3) {
      $$renderer3.push(`<div class="fixed inset-x-0 bottom-[var(--tabs-height)] z-10 rounded-t-[18px] bg-tray text-[#fffaf0]"><div class="mx-auto flex max-w-5xl items-center gap-2.5 px-4 py-3 sm:px-6"><button type="button" class="min-w-0 flex-1 rounded-lg text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-edge"><span class="flex items-center gap-1.5 font-serif text-[18.5px] font-semibold leading-tight"><span>${escape_html(headline())}</span> `);
      Icon($$renderer3, { name: "down", class: "h-4 w-4" });
      $$renderer3.push(`<!----> <span class="sr-only">. Change the week.</span></span> <span class="line-clamp-2 text-[15px] leading-snug text-[#e6d9b8]">${escape_html(names() || "Tap + to add a dinner")}</span></button> <a${attr("href", `${stringify(base)}/plan`)} class="btn-main !min-h-[48px] shrink-0 !rounded-[14px] !px-3.5 !text-[16.5px]">See week</a></div></div> `);
      WeekSheet($$renderer3, {
        get open() {
          return choosingWeek;
        },
        set open($$value) {
          choosingWeek = $$value;
          $$settled = false;
        }
      });
      $$renderer3.push(`<!---->`);
    }
    do {
      $$settled = true;
      $$inner_renderer = $$renderer2.copy();
      $$render_inner($$inner_renderer);
    } while (!$$settled);
    $$renderer2.subsume($$inner_renderer);
  });
}
const SAME_FOOD = [
  ["chickpea", "chick pea", "garbanzo", "garbanzo bean"],
  ["green onion", "scallion", "spring onion"],
  ["shrimp", "prawn"],
  ["cilantro", "fresh coriander", "coriander leaf"],
  ["ground beef", "hamburger meat", "minced beef", "beef mince", "ground chuck", "ground sirloin"],
  ["burger", "hamburger"],
  ["zucchini", "courgette"],
  ["eggplant", "aubergine"],
  ["bell pepper", "sweet pepper", "capsicum"],
  ["arugula", "rocket"],
  ["romaine", "cos lettuce"],
  ["rutabaga", "swede"],
  ["beet", "beetroot"],
  ["ketchup", "catsup"],
  ["mayonnaise", "mayo"],
  ["barbecue", "barbeque", "bbq", "bar b q"],
  ["parmesan", "parm", "parmigiano"],
  ["macaroni", "mac"],
  ["chili", "chile", "chilli"],
  ["yogurt", "yoghurt"],
  ["donut", "doughnut"],
  ["cheese", "cheesy"],
  ["garlic", "garlicky"],
  ["lemon", "lemony"],
  ["butter", "buttery"],
  ["cream", "creamy"],
  ["chocolate", "chocolatey"],
  ["veggie", "vegetable"],
  ["powdered sugar", "confectioners sugar", "icing sugar"],
  ["baking soda", "bicarbonate of soda"],
  ["cornstarch", "corn starch", "cornflour"],
  ["heavy cream", "whipping cream", "double cream"],
  ["chicken broth", "chicken stock", "chicken bouillon"],
  ["beef broth", "beef stock", "beef bouillon"],
  ["vegetable broth", "vegetable stock", "vegetable bouillon"],
  ["slow cooker", "crock pot", "crockpot"],
  ["instant pot", "pressure cooker"],
  ["sheet pan", "baking sheet", "sheet tray"],
  ["skillet", "frying pan"],
  ["hoagie", "sub roll", "hero roll"]
];
const KINDS = {
  pasta: [
    ...["spaghetti", "penne", "linguine", "fettuccine", "rigatoni", "ziti", "rotini", "macaroni"],
    ...["lasagna", "pappardelle", "tagliatelle", "bucatini", "orzo", "ditalini", "farfalle"],
    ...["orecchiette", "cavatappi", "tortellini", "ravioli", "gnocchi", "angel hair", "manicotti"]
  ],
  noodle: ["ramen", "udon", "soba", "lo mein", "vermicelli", "pad thai", "pho"],
  fish: [
    ...["salmon", "cod", "tilapia", "halibut", "tuna", "trout", "mahi mahi", "snapper", "catfish"],
    ...["swordfish", "haddock", "sea bass", "anchovy", "sardine"]
  ],
  seafood: [
    "shrimp",
    "crab",
    "scallop",
    "lobster",
    "clam",
    "mussel",
    "oyster",
    "squid",
    "calamari",
    "fish"
  ],
  cheese: [
    ...["cheddar", "mozzarella", "parmesan", "feta", "ricotta", "gruyere", "provolone"],
    ...[
      "monterey jack",
      "pepper jack",
      "pecorino",
      "gouda",
      "brie",
      "mascarpone",
      "cotija",
      "burrata"
    ]
  ],
  mushroom: ["cremini", "portobello", "shiitake", "oyster mushroom"],
  greens: ["kale", "collard", "chard", "mustard greens"],
  lettuce: ["romaine", "iceberg"],
  soup: ["chowder", "bisque", "minestrone", "gazpacho", "ramen", "pho"],
  steak: ["sirloin", "ribeye", "filet mignon", "flank", "flat iron"],
  sausage: ["chorizo", "bratwurst", "kielbasa", "andouille"],
  veggie: ["vegetarian", "vegan"],
  vegetarian: ["vegan"],
  coriander: ["cilantro"],
  spicy: ["jalapeno", "sriracha", "hot sauce", "chipotle", "cayenne", "gochujang", "chili flakes"],
  chocolate: ["cocoa", "brownie"]
};
const WORDS_INSIDE = {
  meatloaf: ["meat", "loaf"],
  meatball: ["meat", "ball"],
  cheeseburger: ["cheese", "burger"],
  hamburger: ["burger"],
  cheesesteak: ["cheese", "steak"],
  cheesecake: ["cheese", "cake"],
  cupcake: ["cake"],
  shortcake: ["cake"],
  cornbread: ["corn", "bread"],
  flatbread: ["bread"],
  gingerbread: ["ginger", "bread"],
  shortbread: ["bread"],
  popcorn: ["corn"],
  potpie: ["pie"],
  stirfry: ["fry"],
  strawberry: ["berry"],
  blueberry: ["berry"],
  raspberry: ["berry"],
  blackberry: ["berry"],
  cranberry: ["berry"],
  watermelon: ["melon"],
  walnut: ["nut"],
  peanut: ["nut"],
  hazelnut: ["nut"],
  swordfish: ["fish"],
  catfish: ["fish"],
  oatmeal: ["oat"],
  applesauce: ["apple", "sauce"]
};
const NAMED_AFTER = [
  ...["chicken", "beef", "turkey", "vegetable", "fish", "veal", "pork", "mushroom"].flatMap(
    (food) => ["broth", "stock", "bouillon", "base"].map((kind) => `${food} *${kind}`)
  ),
  ...[
    "fish *sauce",
    "oyster *sauce",
    "steak *sauce",
    "pasta *sauce",
    "pizza *sauce",
    "taco *sauce"
  ],
  ...["enchilada *sauce", "chili *sauce", "taco *seasoning", "steak *seasoning", "chili *powder"],
  ...[
    "chili *oil",
    "chili *flakes",
    "chili *crisp",
    "onion *powder",
    "lemon pepper",
    "black pepper"
  ],
  ...["white pepper", "ground pepper", "cracked pepper", "*cayenne pepper", "red pepper *flakes"],
  ...[
    "crushed red pepper",
    "pepper *jack",
    "olive *oil",
    "corn *oil",
    "peanut *oil",
    "corn *syrup"
  ],
  ...[
    "corn *starch",
    "potato *starch",
    "corn *tortillas",
    "egg *noodles",
    "rice *noodles",
    "egg *wash"
  ],
  ...["rice *paper", "rice *vinegar", "rice wine *vinegar", "rice *wine", "apple cider *vinegar"],
  ...["apple *cider", "red wine *vinegar", "white wine *vinegar", "cider *vinegar", "ginger *ale"],
  ...["bread *crumbs", "bread *flour", "cake *flour", "pie *crust", "pie *dough", "pizza *dough"],
  ...["hamburger *buns", "burger *buns", "hot dog *buns", "hamburger *meat", "rolled *oats"],
  ...["cream *cheese", "cream of tartar", "cream of *mushroom soup", "cream of chicken soup"],
  ...[
    "cream of *celery soup",
    "butter *lettuce",
    "butter *beans",
    "*peanut butter",
    "*almond butter"
  ],
  ...["*coconut milk", "*coconut cream", "*coconut oil", "*almond milk", "*oat milk", "*soy milk"],
  ...[
    "cherry *tomatoes",
    "grape *tomatoes",
    "plum *tomatoes",
    "chick *peas",
    "*vanilla bean",
    "bean *sprouts",
    "*chocolate chips",
    "clam *juice"
  ]
];
const SEASONING_WORDS = [
  ...["salt", "kosher", "sea", "table", "flaky", "fine", "coarse", "coarsely", "finely", "freshly"],
  ...["fresh", "ground", "cracked", "black", "white", "and", "or", "to", "taste", "pinch", "of"],
  ...["tsp", "teaspoon", "tbsp", "tablespoon", "1", "2", "3", "4"]
];
const SMALL_WORDS = [
  ...[
    "a",
    "an",
    "and",
    "the",
    "with",
    "of",
    "in",
    "on",
    "or",
    "for",
    "from",
    "to",
    "n",
    "my",
    "our"
  ]
];
const ASKING_WORDS = [
  "recipe",
  "recipes",
  "easy",
  "best",
  "idea",
  "ideas",
  "some"
];
const SIDE_WORDS = [
  "with",
  "in",
  "on",
  "over",
  "from",
  "for",
  "alla",
  "au"
];
const PLAIN_PAN_WORDS = [
  "pan",
  "pot",
  "dish",
  "oven",
  "bowl",
  "maker",
  "tin"
];
const REAL_FOODS = [
  ...[
    "beet",
    "leek",
    "lamb",
    "clam",
    "crab",
    "cod",
    "carp",
    "duck",
    "goose",
    "veal",
    "venison",
    "bison"
  ],
  ...[
    "bass",
    "sole",
    "squid",
    "octopus",
    "mint",
    "lime",
    "mango",
    "peach",
    "pear",
    "plum",
    "prune"
  ],
  ...["date", "fig", "grape", "melon", "papaya", "guava", "rhubarb", "radish", "raisin", "turnip"],
  ...["parsnip", "fennel", "okra", "kale", "chard", "endive", "cress", "quinoa", "farro", "barley"],
  ...[
    "bulgur",
    "millet",
    "rye",
    "grits",
    "polenta",
    "couscous",
    "tofu",
    "tempeh",
    "seitan",
    "natto"
  ],
  ...[
    "brie",
    "gouda",
    "cashew",
    "pecan",
    "almond",
    "tart",
    "torte",
    "tarte",
    "crepe",
    "scone",
    "cake"
  ],
  ...[
    "kefir",
    "ghee",
    "lard",
    "suet",
    "sage",
    "cumin",
    "clove",
    "mace",
    "caper",
    "curd",
    "roux",
    "rabbit"
  ]
];
const SPECIAL_FORMS = {
  ...Object.fromEntries(
    [
      ...[
        "fries",
        "greens",
        "baking",
        "roasting",
        "corned",
        "breaded",
        "pudding",
        "stuffing",
        "swiss"
      ],
      ...[
        "dressing",
        "dumpling",
        "filling",
        "frosting",
        "topping",
        "seasoning",
        "herring",
        "molasses"
      ]
    ].map((word) => [word, word])
  ),
  knives: "knif",
  pureed: "pure"
};
const plain = (text) => text.normalize("NFD").replace(/[\p{M}'’‘`]/gu, "").toLowerCase();
function splitWords(text) {
  return [...text.matchAll(/[\p{L}\p{N}\p{M}]+(?:['’‘`][\p{L}\p{M}]+)*/gu)].map((match) => ({
    text: plain(match[0]),
    start: match.index,
    end: match.index + match[0].length
  })).filter((word) => word.text !== "");
}
function singular(word) {
  if (word.length < 4 || !word.endsWith("s") || /(?:ss|us|is)$/.test(word)) return word;
  if (/(?:loa|lea|hal|cal|shel)ves$/.test(word)) return `${word.slice(0, -3)}f`;
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  return word.slice(0, -1);
}
const undouble = (word) => word.replace(/([bcdgkmnprt])\1$/, "$1");
const special = new Map(Object.entries(SPECIAL_FORMS));
const cache = /* @__PURE__ */ new Map();
function baseForm(word) {
  let form = cache.get(word);
  if (form === void 0) cache.set(word, form = findBase(word));
  return form;
}
function findBase(word) {
  let form = singular(word);
  const known2 = special.get(word) ?? special.get(form);
  if (known2) return known2;
  if (/..ied$/.test(form)) form = `${form.slice(0, -3)}y`;
  else if (/[aeiouy].*[^e]ed$/.test(form) && form.length > 4) form = undouble(form.slice(0, -2));
  else if (/[aeiouy].*ing$/.test(form) && form.length > 5) form = undouble(form.slice(0, -3));
  if (form.length > 4 && form.endsWith("ie")) form = `${form.slice(0, -2)}y`;
  if (form.length > 3 && form.endsWith("e")) form = form.slice(0, -1);
  return form.length > 2 ? form.replace(/y$/, "i") : form;
}
const MOST_RECENT = 5;
const tidy = (search) => search.replace(/\s+/g, " ").replace(/^[\s,;]+|[\s,;]+$/g, "");
function readRecent(raw) {
  try {
    const saved = JSON.parse(raw ?? "");
    if (!Array.isArray(saved)) return [];
    return saved.filter((item) => typeof item === "string" && tidy(item) !== "").slice(0, MOST_RECENT);
  } catch {
    return [];
  }
}
const KEY = "our-table:recent-searches";
function load() {
  try {
    return readRecent(localStorage.getItem(KEY));
  } catch {
    return [];
  }
}
let list = load();
const recentSearches = {
  get list() {
    return list;
  }
};
const VOWELS = "aeiouy";
const allowed = (length) => length < 5 ? 1 : length < 8 ? 1.5 : 2;
function slips(typed, word, stillTyping) {
  const rows = [Array.from({ length: word.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= typed.length; i++) {
    const row = [i];
    const a = typed[i - 1];
    for (let j = 1; j <= word.length; j++) {
      const b = word[j - 1];
      const extra = a === typed[i - 2] ? 0.5 : 1;
      const missed = b === word[j - 2] ? 0.5 : 1;
      const wrong = a === b ? 0 : VOWELS.includes(a) && VOWELS.includes(b) ? 0.7 : 1;
      row[j] = Math.min(rows[i - 1][j] + extra, row[j - 1] + missed, rows[i - 1][j - 1] + wrong);
      if (i > 1 && j > 1 && a === word[j - 2] && typed[i - 2] === b && a !== b) {
        row[j] = Math.min(row[j], rows[i - 2][j - 2] + 0.8);
      }
    }
    rows.push(row);
  }
  const last = rows[typed.length];
  return stillTyping ? Math.min(...last.slice(typed.length - 1), Infinity) + 0.3 : last[word.length];
}
function typoCost(typed, word, stillTyping) {
  const limit = allowed(typed.length);
  if (word.length < 3 || word.length < typed.length - 2) return null;
  const first = typed[0] === word[0] ? 0 : typed[0] === word[1] && typed[1] === word[0] ? 0 : 1;
  if (first > 0 && typed.length < 6) return null;
  let cost = Math.min(
    slips(typed, word, false),
    slips(baseForm(typed), baseForm(word), false) + (baseForm(word) === word ? 0 : 0.01)
  );
  if (stillTyping && typed.length > 4 && word.length > typed.length) {
    const half = slips(typed, word, true);
    if (half <= 1) cost = Math.min(cost, half);
  }
  cost += first * 0.5;
  return cost <= limit ? cost : null;
}
const FIELD_SCORE = { title: 100, main: 60, food: 40, tag: 30, pan: 15 };
const SAME = 0.85;
const KIND = 0.6;
const INSIDE = 0.8;
const BEGINS = 0.7;
const NAME_ONLY = 0.4;
const known = /* @__PURE__ */ new Map();
const starts = /* @__PURE__ */ new Set();
let longest = 1;
const basesOf = (text) => splitWords(text).map((word) => baseForm(word.text));
function know(text) {
  const bases = basesOf(text);
  const key = bases.join(" ");
  longest = Math.max(longest, bases.length);
  if (bases.length > 1) starts.add(bases[0]);
  let entry = known.get(key);
  if (!entry) known.set(key, entry = { same: [], kinds: [], phrase: bases.length > 1 });
  return entry;
}
const sameForm = (group) => `=${group[0]}`;
const kindForm = (kind) => `<${basesOf(kind).join(" ")}`;
for (const group of SAME_FOOD) for (const name of group) know(name).same.push(sameForm(group));
for (const [kind, foods] of Object.entries(KINDS)) {
  for (const food of foods) {
    const group = SAME_FOOD.find((names) => names.includes(food)) ?? [food];
    for (const name of group) know(name).kinds.push(kindForm(kind));
  }
}
for (const name of NAMED_AFTER) {
  know(name.replaceAll("*", "")).alone = name.split(" ").map((word) => word.startsWith("*"));
}
const inside = new Map(
  Object.entries(WORDS_INSIDE).map(([word, foods]) => [baseForm(word), foods.map(baseForm)])
);
const small = new Set(SMALL_WORDS);
const asking = /* @__PURE__ */ new Set([...SMALL_WORDS, ...ASKING_WORDS]);
const sides = new Set(SIDE_WORDS);
const seasoning = new Set(SEASONING_WORDS.map(baseForm));
const plainPans = new Set(PLAIN_PAN_WORDS.map(baseForm));
const realFoods = /* @__PURE__ */ new Set([
  ...REAL_FOODS.map(baseForm),
  ...[...known.keys()].filter((key) => !key.includes(" ")),
  ...inside.keys()
]);
const PEPPER = baseForm("pepper");
function readForms(words, bases, field) {
  const best = /* @__PURE__ */ new Map();
  const add = (form, score, from, to) => {
    const had = best.get(form);
    if (!had || had.score < score) best.set(form, { form, score, from, to });
  };
  const addWord = (base2, score, from, to) => {
    add(base2, score, from, to);
    for (const form of known.get(base2)?.same ?? []) add(form, score, from, to);
    for (const form of known.get(base2)?.kinds ?? []) add(form, score, from, to);
    for (const food of inside.get(base2) ?? []) addWord(food, score * INSIDE, from, to);
  };
  const notAlone = /* @__PURE__ */ new Set();
  for (let from = 0; from < bases.length; from++) {
    if (!starts.has(bases[from])) continue;
    for (let to = from + 1; to < Math.min(bases.length, from + longest); to++) {
      const key = bases.slice(from, to + 1).join(" ");
      const phrase = known.get(key);
      if (!phrase) continue;
      for (const form of [key, ...phrase.same, ...phrase.kinds]) add(form, 1, from, to);
      if (field !== "food") continue;
      phrase.alone?.forEach((alone, at) => alone || notAlone.add(from + at));
    }
  }
  if (field === "food" && bases.every((base2) => base2 === PEPPER || seasoning.has(base2))) {
    notAlone.add(bases.indexOf(PEPPER));
  }
  bases.forEach((base2, at) => {
    if (small.has(words[at].text)) return;
    if (notAlone.has(at)) add(`~${base2}`, 1, at, at);
    else addWord(base2, 1, at, at);
    if (at + 1 < bases.length && !small.has(words[at + 1].text)) {
      const joined = baseForm(words[at].text + words[at + 1].text);
      if (!best.has(joined)) add(joined, 0.98, at, at + 1);
    }
  });
  return [...best.values()];
}
function dishAt(words) {
  const side = words.findIndex((word, at) => at > 0 && sides.has(word.text));
  return (side < 0 ? words.length : side) - 1;
}
const asText = (value) => typeof value === "string" ? value : "";
const asList = (value) => Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
function buildSearchIndex(entries) {
  const index = { entries, parts: [], places: /* @__PURE__ */ new Map(), written: /* @__PURE__ */ new Map() };
  const read = /* @__PURE__ */ new Map();
  const write = (text, form, uses = 1) => {
    let word = index.written.get(text);
    if (!word) index.written.set(text, word = { forms: /* @__PURE__ */ new Set(), uses: 0 });
    word.forms.add(form);
    word.uses += uses;
  };
  const file = (recipe, field, text) => {
    if (!text.trim()) return;
    const key = `${field}:${text}`;
    let name = read.get(key);
    if (!name) {
      const words2 = splitWords(text);
      const bases2 = words2.map((word) => baseForm(word.text));
      read.set(key, name = { words: words2, bases: bases2, forms: readForms(words2, bases2, field) });
    }
    const { words, bases, forms } = name;
    const part = index.parts.push({ field, recipe, text, words, bases }) - 1;
    const dish = field === "title" ? dishAt(words) : -1;
    for (const { form, score, from, to } of forms) {
      let places = index.places.get(form);
      if (!places) index.places.set(form, places = []);
      const share = (to - from + 1) / words.length;
      const extra = field === "title" ? (to === dish ? 8 : 0) + share * 10 : share * 4;
      places.push({ score: FIELD_SCORE[field] * score + extra, part, from, to });
      if (from === to && form === bases[from]) write(words[from].text, form);
    }
  };
  entries.forEach((entry, recipe) => {
    file(recipe, "title", asText(entry.title));
    file(recipe, "main", asText(entry.protein));
    for (const name of asList(entry.ingredientNames)) file(recipe, "food", name);
    for (const tag of asList(entry.tags)) file(recipe, "tag", tag);
    for (const pan of asList(entry.equipment)) file(recipe, "pan", pan);
  });
  for (const group of SAME_FOOD) {
    if (!index.places.has(sameForm(group))) continue;
    for (const name of group) if (!/[ -]/.test(name)) write(name, sameForm(group), 0);
  }
  for (const kind of Object.keys(KINDS)) {
    if (index.places.has(kindForm(kind))) write(kind, kindForm(kind), 0);
  }
  return index;
}
const has = (index, way) => index.places.has(way.form);
const waysFor = (key, base2 = key) => [
  { form: key, worth: 1 },
  ...(known.get(key)?.same ?? []).map((form) => ({ form, worth: SAME })),
  { form: `<${base2}`, worth: KIND }
];
function beginningWith(index, letters) {
  const forms = /* @__PURE__ */ new Set();
  for (const [text, { forms: some }] of index.written) {
    if (text.startsWith(letters)) for (const form of some) forms.add(form);
  }
  return [...forms].map((form) => ({ form, worth: BEGINS }));
}
function fixTypo(index, typed, stillTyping) {
  if (typed.length < 4 || /\d/.test(typed) || realFoods.has(baseForm(typed))) return null;
  let best = null;
  for (const [text, { uses }] of index.written) {
    const cost = typoCost(typed, text, stillTyping);
    if (cost === null) continue;
    if (!best || cost < best.cost || cost === best.cost && uses > best.uses) {
      best = { text, cost, uses };
    }
  }
  return best?.text ?? null;
}
function readWord(index, typed, last, loose) {
  const base2 = baseForm(typed);
  const whole = waysFor(base2).filter((way) => has(index, way));
  const begins = whole.length === 0 && (last || typed.length > 2) || loose && last ? beginningWith(index, typed) : [];
  if (whole.length + begins.length > 0) return { typed, ways: [...whole, ...begins], exact: typed };
  const nameOnly = { form: `~${base2}`, worth: NAME_ONLY };
  if (has(index, nameOnly)) return { typed, ways: [nameOnly] };
  const read = fixTypo(index, typed, last);
  if (!read) return { typed, ways: [] };
  const forms = [...index.written.get(read).forms];
  return {
    typed,
    read,
    ways: forms.flatMap((form) => waysFor(form)).filter((way) => has(index, way))
  };
}
function readTerms(index, words, loose) {
  const terms = [];
  const bases = words.map((word) => baseForm(word.text));
  for (let at = 0; at < words.length; ) {
    let taken = 0;
    for (let size = Math.min(longest, words.length - at); size > 1 && !taken; size--) {
      const key = bases.slice(at, at + size).join(" ");
      const typed = words.slice(at, at + size).map((word) => word.text);
      const ways = known.has(key) ? waysFor(key).filter((way) => has(index, way)) : [];
      if (ways.length > 0) {
        terms.push({ typed: typed.join(" "), ways });
        taken = size;
      } else if (size === 2) {
        const joined = baseForm(typed.join(""));
        const oneWord = inside.has(joined) || [joined, typed.join("")].some((w) => index.written.has(w));
        const way = { form: joined, worth: 1 };
        if (oneWord && has(index, way)) {
          const together = bases.slice(at, at + 2).map((base2) => waysFor(base2));
          terms.push({ typed: typed.join(" "), ways: [way], together });
          taken = size;
        }
      }
    }
    if (!taken) {
      terms.push(readWord(index, words[at].text, at === words.length - 1, loose));
      taken = 1;
    }
    at += taken;
  }
  return terms;
}
function findTerm(index, term, alone, panWords) {
  const found = /* @__PURE__ */ new Map();
  const add = (place, worth) => {
    const part = index.parts[place.part];
    if (part.field === "pan" && !alone && !saysPan(part, place, panWords)) return;
    const exact = term.exact !== void 0 && part.words[place.from].text === term.exact;
    const hit = { ...place, score: place.score * worth + (exact ? 3 : 0) };
    const hits = found.get(part.recipe);
    if (!hits) found.set(part.recipe, [hit]);
    else if (hit.score > hits[0].score) hits.unshift(hit);
    else hits.push(hit);
  };
  for (const way of term.ways)
    for (const place of index.places.get(way.form) ?? []) add(place, way.worth);
  if (term.together) {
    const [first, second] = term.together.map((ways) => {
      const byPart = /* @__PURE__ */ new Map();
      for (const way of ways)
        for (const place of index.places.get(way.form) ?? []) byPart.set(place.part, place);
      return byPart;
    });
    for (const [part, a] of first) {
      const b = second.get(part);
      if (!b) continue;
      const [from, to] = [Math.min(a.from, b.from), Math.max(a.to, b.to)];
      add({ part, from, to, score: Math.min(a.score, b.score) }, INSIDE);
    }
  }
  return found;
}
function saysPan(part, place, typed) {
  const said = part.bases.filter((base2) => typed.has(base2)).length;
  if (said > 1 || said === part.bases.length || place.to > place.from) return true;
  return place.to === part.bases.length - 1 && !plainPans.has(part.bases[place.to]);
}
function matchRecipe(recipe, found) {
  const at = found.map((places) => places.get(recipe)?.[0] ?? null);
  let score = at.reduce((sum, hit) => sum + (hit?.score ?? 0), 0);
  for (let i = 1; i < at.length; i++) {
    const pairs = (found[i - 1].get(recipe) ?? []).flatMap(
      (a) => (found[i].get(recipe) ?? []).filter((b) => a.part === b.part).map((b) => b.from === a.to + 1 ? 20 : 8)
    );
    score += Math.max(0, ...pairs);
  }
  return { recipe, score, at };
}
function findAll(index, words, loose) {
  const terms = readTerms(index, words, loose);
  const typed = new Set(words.map((word) => baseForm(word.text)));
  const found = terms.map((term) => findTerm(index, term, terms.length === 1, typed));
  const [first, ...rest] = found;
  const matches = [...first.keys()].filter((recipe) => rest.every((places) => places.has(recipe))).map((recipe) => matchRecipe(recipe, found));
  return { terms, found, matches };
}
function searchWords(index, words) {
  const strict = findAll(index, words, false);
  if (strict.matches.length > 0) return strict;
  const loose = findAll(index, words, true);
  if (loose.matches.length > 0) return loose;
  const last = words.at(-1).text;
  if (words.length > 1 && SMALL_WORDS.some((word) => word.startsWith(last))) {
    const without = searchWords(index, words.slice(0, -1));
    if (without.matches.length > 0) return without;
  }
  return strict;
}
function searchFood(index, words) {
  const all = searchWords(index, words);
  if (all.matches.length > 0) return all;
  const said = words.filter((_, at) => {
    const { found } = findAll(index, [words[at]], false);
    return found[0].size > 0;
  });
  for (const some of [said, said.slice(-1)]) {
    if (some.length === 0) return all;
    const fewer = searchWords(index, some);
    if (fewer.matches.length > 0) return fewer;
  }
  return all;
}
const rarity = (index, found) => found.size === 0 ? 0 : Math.log(1 + index.entries.length / found.size);
const MOST_CLOSE = 12;
function closest(index, { found }) {
  const weights = found.map((places) => rarity(index, places));
  const recipes = new Set(found.flatMap((places) => [...places.keys()]));
  const ranked = [...recipes].map((recipe) => {
    const match = matchRecipe(recipe, found);
    const worth = match.at.reduce(
      (sum, hit, i) => sum + (hit ? weights[i] * (hit.score / 100) ** 2 : 0),
      0
    );
    return { ...match, score: worth };
  }).sort((a, b) => b.score - a.score || a.recipe - b.recipe);
  return ranked.filter((match) => match.score >= ranked[0].score * 0.35).slice(0, MOST_CLOSE);
}
const MOST_NAMED = 4;
function explain(index, hits) {
  const marks = /* @__PURE__ */ new Map();
  for (const hit of hits) marks.set(hit.part, [...marks.get(hit.part) ?? [], hit]);
  const why = [];
  const say = (intro, fields) => {
    const names = [...marks].filter(([part]) => fields.includes(index.parts[part].field));
    if (names.length === 0) return;
    why.push({ text: `${why.length > 0 ? " · " : ""}${intro} ` });
    const shown = names.slice(0, MOST_NAMED);
    const more = names.length - shown.length;
    shown.forEach(([part, places], i) => {
      if (i > 0) why.push({ text: i === shown.length - 1 && more === 0 ? " and " : ", " });
      why.push(...mark(index.parts[part], places));
    });
    if (more > 0) why.push({ text: ` and ${more} more` });
  };
  say("has", ["title", "main", "food"]);
  say("tagged", ["tag"]);
  say("uses", ["pan"]);
  return why;
}
function mark(part, places) {
  const strong = /* @__PURE__ */ new Set();
  for (const { from, to } of places) for (let at2 = from; at2 <= to; at2++) strong.add(at2);
  const whole = part.field === "food" || part.field === "tag" || part.field === "pan";
  const text = whole ? part.text : part.text.toLowerCase();
  const pieces = [];
  let end = whole ? 0 : -1;
  const at = [...strong].sort((a, b) => a - b);
  for (let i = 0; i < at.length; ) {
    let last = i;
    while (at[last + 1] === at[last] + 1) last++;
    const { start } = part.words[at[i]];
    const stop = part.words[at[last]].end;
    if (end >= 0 && start > end) pieces.push({ text: text.slice(end, start) });
    pieces.push({ text: text.slice(start, stop), strong: true });
    end = stop;
    i = last + 1;
  }
  if (whole && end < text.length) pieces.push({ text: text.slice(end) });
  return pieces;
}
const MOST_WORDS = 12;
function wordsOf(text) {
  const words = splitWords(text);
  const telling = words.filter((word) => !asking.has(word.text));
  return (telling.length > 0 ? telling : words).slice(0, MOST_WORDS);
}
const inName = (index, hit) => index.parts[hit.part].field === "title" || index.parts[hit.part].field === "main";
const everything = (entries) => ({
  hits: entries.map((entry) => ({ entry, why: [], foods: 0 })),
  close: false,
  missing: [],
  corrections: [],
  foods: 0
});
function notInName(index, found, recipe, at) {
  const parts = new Set(at.flatMap((hit) => hit && !inName(index, hit) ? [hit.part] : []));
  return found.flatMap((places) => (places.get(recipe) ?? []).filter((hit) => parts.has(hit.part)));
}
function searchRecipes(index, text) {
  const typed = text.split(/[,;\n]/).map(wordsOf).filter((words) => words.length > 0).slice(0, MOST_WORDS);
  const empty = { close: false, missing: [], corrections: [], foods: 0 };
  if (typed.length === 0) return everything(index.entries);
  const groups = typed.map(
    (words) => typed.length > 1 ? searchFood(index, words) : searchWords(index, words)
  );
  const terms = groups.flatMap((group2) => group2.terms);
  const said = {
    missing: terms.filter((term) => term.ways.length === 0).map((term) => term.typed),
    corrections: terms.flatMap(({ typed: typed2, read }) => read ? [{ typed: typed2, read }] : [])
  };
  if (groups.length > 1)
    return { ...empty, ...said, foods: groups.length, hits: useUp(index, groups) };
  const [group] = groups;
  const close = group.matches.length === 0;
  const matches = close ? closest(index, group) : [...group.matches].sort((a, b) => b.score - a.score || a.recipe - b.recipe);
  return {
    ...empty,
    ...said,
    close: close && matches.length > 0,
    hits: matches.map(({ recipe, at }) => ({
      entry: index.entries[recipe],
      why: explain(index, notInName(index, group.found, recipe, at)),
      foods: 0
    }))
  };
}
function useUp(index, groups) {
  const recipes = /* @__PURE__ */ new Map();
  for (const { matches, found } of groups) {
    const rare = matches.length === 0 ? 0 : Math.log(1 + index.entries.length / matches.length);
    for (const match of matches) {
      let recipe = recipes.get(match.recipe);
      if (!recipe) recipes.set(match.recipe, recipe = { foods: 0, rare: 0, score: 0, hits: [] });
      recipe.foods += 1;
      recipe.rare += rare;
      recipe.score += match.score;
      for (const places of found) {
        const all = places.get(match.recipe);
        recipe.hits.push(all.find((hit) => index.parts[hit.part].field === "food") ?? all[0]);
      }
    }
  }
  return [...recipes].sort(([a, x], [b, y]) => y.foods - x.foods || y.rare - x.rare || y.score - x.score || a - b).map(([recipe, { foods, hits }]) => ({
    entry: index.entries[recipe],
    foods,
    why: explain(index, hits)
  }));
}
const quoted = (words, joint) => {
  const marked = words.map((word) => `“${word}”`);
  return marked.length > 1 ? `${marked.slice(0, -1).join(", ")} ${joint} ${marked.at(-1)}` : marked[0];
};
function countLabel(count, { close }) {
  if (close) return `${count} close ${count === 1 ? "match" : "matches"}`;
  return `${count} ${count === 1 ? "recipe" : "recipes"}`;
}
function searchNote(search, result) {
  const { close, corrections, foods, missing } = result;
  const lines = [];
  if (corrections.length > 0) {
    const typed = corrections.map((word) => word.typed);
    const read = corrections.map((word) => word.read);
    lines.push(`Nothing says ${quoted(typed, "or")}, so these are for ${quoted(read, "and")}.`);
  }
  if (foods > 0) lines.push("Recipes with the most of these come first.");
  if (missing.length > 0) lines.push(`Nothing here has ${quoted(missing, "or")}.`);
  else if (close) lines.push(`No recipe has all of “${search.trim()}”.`);
  if (close) lines.push("These are the closest.");
  return lines.join(" ");
}
function describeEmpty(picks2, result, found) {
  const search = picks2.search.trim();
  if (!search) return { text: describeFilters(picks2), clear: "filters" };
  if (found === 0) return { text: `Nothing here has “${search}” in it.`, clear: "search" };
  if (result.close) {
    return {
      text: `No recipe has all of “${search}”, and the closest ones don’t fit the filters you picked.`,
      clear: "filters"
    };
  }
  return {
    text: `${found} ${found === 1 ? "recipe matches" : "recipes match"} “${search}”, but not the filters you picked.`,
    clear: "filters"
  };
}
function describeFilters(picks2) {
  const mains = picks2.filters.filter((filter) => filter.kind === "main");
  const time = picks2.filters.find((filter) => filter.kind === "time");
  const only = picks2.filters.length === mains.length + (time ? 1 : 0) && !picks2.hideAvoided;
  if (!only || !time) return "Nothing fits all the filters you picked.";
  const names = mains.map((main) => main.value.toLowerCase());
  const what = names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names.at(-1)}` : names[0];
  return `No ${what ? `${what} ` : ""}recipe takes ${time.value === "60" ? "an hour" : `${time.value} minutes`} or less.`;
}
function moreWithoutFilters(search, found, shown) {
  const more = found - shown;
  if (!search.trim() || more <= 0) return "";
  return `${more} more ${more === 1 ? "matches" : "match"} “${search.trim()}” without your filters.`;
}
function _page($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let addOpen = false;
    let filtersOpen = false;
    const busy = new SvelteSet();
    const entries = derived(() => recipeIndexStore.entries);
    const picks2 = derived(() => filterPicks.current);
    const week = derived(() => weekLabel(weeklyPlanStore.weekStartDate));
    const plannedIds = derived(() => new Set(weeklyPlanStore.meals.map((meal) => meal.recipeId)));
    const avoids = derived(() => householdStore.dietaryExclusions);
    const avoidedById = derived(() => new Map(avoids().length === 0 ? [] : entries().map((entry) => [
      entry.id,
      matchDietaryExclusions(entry.ingredientNames, entry.tags, avoids(), entry.allergens)
    ])));
    const isAvoided = (entry) => (avoidedById().get(entry.id)?.length ?? 0) > 0;
    const index = derived(() => buildSearchIndex(entries()));
    const result = derived(() => picks2().search.trim() ? searchRecipes(index(), picks2().search) : everything(entries()));
    const found = derived(() => result().hits.map((hit) => hit.entry));
    const shown = derived(() => result().hits.filter((hit) => fitsFilters(hit.entry, picks2(), isAvoided)));
    const empty = derived(() => describeEmpty(picks2(), result(), found().length));
    const note = derived(() => searchNote(picks2().search, result()));
    const more = derived(() => moreWithoutFilters(picks2().search, found().length, shown().length));
    const available = derived(() => listFilters(entries()));
    let frontPicks = filterPicks.current;
    const row = derived(() => quickRow(frontPicks, available()));
    const problem = derived(() => weeklyPlanStore.error ?? recipeIndexStore.error);
    let $$settled = true;
    let $$inner_renderer;
    function $$render_inner($$renderer3) {
      head("1uha8ag", $$renderer3, ($$renderer4) => {
        $$renderer4.title(($$renderer5) => {
          $$renderer5.push(`<title>Recipes · Our Table</title>`);
        });
      });
      {
        let action = function($$renderer4) {
          $$renderer4.push(`<button type="button" class="bar-button bar-button-outline">Add recipe</button>`);
        };
        ScreenBar($$renderer3, { title: "Recipes", action });
      }
      $$renderer3.push(`<!----> <main class="mx-auto max-w-5xl pb-[calc(var(--tabs-height)+7rem)]">`);
      if (entries().length > 0) {
        $$renderer3.push(`<!--[0--><section aria-label="Search and filters" class="border-b border-gold pt-3.5"><div class="flex gap-2 px-4 sm:px-6">`);
        SearchBox($$renderer3, {
          value: picks2().search,
          recent: recentSearches.list
        });
        $$renderer3.push(`<!----> <button type="button" class="btn-second w-[112px] shrink-0 !rounded-[14px]">Filters</button></div> <div role="group" aria-label="Quick filters" class="flex gap-2 overflow-x-auto px-4 py-2.5 [scrollbar-width:none] sm:px-6 [&amp;::-webkit-scrollbar]:hidden"><!--[-->`);
        const each_array = ensure_array_like(row());
        for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
          let filter = each_array[$$index];
          $$renderer3.push(`<button type="button" class="chip shrink-0"${attr("aria-pressed", isPicked(picks2(), filter))}>${escape_html(filterLabel(filter))} `);
          if (filter.kind === "main") {
            $$renderer3.push(`<!--[0--><span class="ml-1.5 text-[15px] font-normal">${escape_html(countForMain(found(), picks2(), filter, isAvoided))}</span>`);
          } else {
            $$renderer3.push("<!--[-1-->");
          }
          $$renderer3.push(`<!--]--></button>`);
        }
        $$renderer3.push(`<!--]--></div></section>`);
      } else {
        $$renderer3.push("<!--[-1-->");
      }
      $$renderer3.push(`<!--]--> <div class="px-4 sm:px-6">`);
      if (problem()) {
        $$renderer3.push(`<!--[0--><p role="alert" class="alert-box mt-3">${escape_html(problem())}</p>`);
      } else {
        $$renderer3.push("<!--[-1-->");
      }
      $$renderer3.push(`<!--]--> `);
      if (entries().length === 0) {
        $$renderer3.push(`<!--[1--><div class="pt-[18px]">`);
        ArtCard($$renderer3, {
          title: "No recipes yet",
          text: "Add your first one from a link, a paste or by hand.",
          children: ($$renderer4) => {
            $$renderer4.push(`<button type="button" class="btn-main">Add a recipe</button> <button type="button" class="btn-second !min-h-[54px]"${attr("disabled", recipeIndexStore.syncing, true)}>${escape_html("Look for saved recipes")}</button>`);
          }
        });
        $$renderer3.push(`<!----></div>`);
      } else if (shown().length === 0) {
        $$renderer3.push(`<!--[2--><div class="pt-[18px]">`);
        ArtCard($$renderer3, {
          title: "No recipes match",
          text: empty().text,
          children: ($$renderer4) => {
            if (empty().clear === "filters") {
              $$renderer4.push(`<!--[0--><button type="button" class="btn-main">Clear filters</button>`);
            } else {
              $$renderer4.push(`<!--[-1--><button type="button" class="btn-main">Clear the search</button>`);
            }
            $$renderer4.push(`<!--]-->`);
          }
        });
        $$renderer3.push(`<!----></div>`);
      } else {
        $$renderer3.push(`<!--[-1--><div class="flex min-h-[44px] items-center justify-between"><p class="text-[16px] font-bold text-heading" role="status">${escape_html(countLabel(shown().length, result()))}</p> `);
        if (hasPicks(picks2())) {
          $$renderer3.push(`<!--[0--><button type="button" class="text-link">Clear</button>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--></div> `);
        if (note()) {
          $$renderer3.push(`<!--[0--><p class="mb-1.5 max-w-prose text-[16px] leading-snug text-muted" role="status">${escape_html(note())}</p>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--> `);
        DietNote($$renderer3, { class: "mb-1" });
        $$renderer3.push(`<!----> <div class="gap-x-8 min-[680px]:grid min-[680px]:grid-cols-2"><!--[-->`);
        const each_array_1 = ensure_array_like(shown());
        for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
          let { entry, why } = each_array_1[$$index_1];
          RecipeRow($$renderer3, {
            entry,
            week: week(),
            planned: plannedIds().has(entry.id),
            busy: busy.has(entry.id),
            avoided: avoidedById().get(entry.id),
            dietNotChecked: avoids().length > 0 && !canCheckDiet(entry.ingredientNames),
            why
          });
        }
        $$renderer3.push(`<!--]--></div> `);
        if (more()) {
          $$renderer3.push(`<!--[0--><p class="pt-3 text-[16px] leading-snug text-muted">${escape_html(more())} <button type="button" class="text-link">Clear filters</button></p>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]-->`);
      }
      $$renderer3.push(`<!--]--></div></main> `);
      if (shown().length > 0) {
        $$renderer3.push("<!--[0-->");
        WeekStrip($$renderer3);
      } else {
        $$renderer3.push("<!--[-1-->");
      }
      $$renderer3.push(`<!--]--> `);
      CaptureDialog($$renderer3, {
        get open() {
          return addOpen;
        },
        set open($$value) {
          addOpen = $$value;
          $$settled = false;
        }
      });
      $$renderer3.push(`<!----> `);
      FiltersDialog($$renderer3, {
        entries: entries(),
        found: found(),
        isAvoided,
        avoidsFoods: avoids().length > 0,
        count: shown().length,
        onclose: () => frontPicks = filterPicks.current,
        get open() {
          return filtersOpen;
        },
        set open($$value) {
          filtersOpen = $$value;
          $$settled = false;
        }
      });
      $$renderer3.push(`<!---->`);
    }
    do {
      $$settled = true;
      $$inner_renderer = $$renderer2.copy();
      $$render_inner($$inner_renderer);
    } while (!$$settled);
    $$renderer2.subsume($$inner_renderer);
  });
}
export {
  _page as default
};
