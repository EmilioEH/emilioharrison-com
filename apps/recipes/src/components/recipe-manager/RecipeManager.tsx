import { format, startOfWeek } from 'date-fns'
import React, { useState, useEffect, useRef, Suspense } from 'react'
import { lazyWithReload } from '../../lib/lazy-with-reload'
import { ViewSkeleton } from '../ui/ViewSkeleton'
import { AnimatePresence, motion } from 'framer-motion'

import { RecipeHeader } from './RecipeHeader'
import { FamilySetup } from './FamilySetup'
import type { Recipe, FamilyRecipeData } from '../../lib/types'

// --- Hooks ---
import { useRecipes } from './hooks/useRecipes'
import { useBootstrap } from './hooks/useBootstrap'
import { useIdentityResolution } from './hooks/useIdentityResolution'
import { useFilteredRecipes } from './hooks/useFilteredRecipes'
import { useFirebaseAuthSync } from '../../lib/useFirebaseAuthSync'

import { useRecipeActions } from './hooks/useRecipeActions'
import { useRouter } from './hooks/useRouter'
import { useImports } from '../../lib/hooks/useImports'
import { useRecipeHandlers } from './hooks/useRecipeHandlers'
import { useRecipeContext } from './hooks/useRecipeContext'
import { useFamilySync } from './hooks/useFamilySync'
import { useScrollBroadcaster } from './hooks/useScrollBroadcaster'

import { useStore } from '@nanostores/react'
import {
  currentWeekRecipes,
  addRecipeToWeek,
  removeRecipeFromWeek,
  isPlannedForActiveWeek,
  plannedWeekFor,
  $weekOverlayOpen,
  weekState,
} from '../../lib/weekStore'
import { familyActions, $currentFamily } from '../../lib/familyStore'
import { recipeActions } from '../../lib/recipeStore'
import { confirm } from '../../lib/dialogStore'
import { useDiscardGuard } from '../../lib/hooks/useDiscardGuard'
// --- Sub-Components ---
import { RecipeManagerView } from './RecipeManagerView'
import { RecipeLibrary } from './RecipeLibrary'
import { RecipeFilters } from './RecipeFilters'
import { RecipeControlBar } from './RecipeControlBar'
import { ShareRecipeDialog } from './dialogs/ShareRecipeDialog'

import { CalendarPicker } from './week-planner/CalendarPicker'
import { BottomTabBar } from './BottomTabBar'
import { weekTabLabel, weekPhrase } from '../../lib/week-labels'

import { ResponsiveModal } from '../ui/ResponsiveModal'
import { LazyViewErrorBoundary } from '../ui/LazyViewErrorBoundary'

// ViewMode is now imported from useRouter

// Code-split: the week planner and the recipe editor are each only needed
// once the user navigates away from the library view.
const WeekWorkspace = lazyWithReload(() =>
  import('./week-planner/WeekWorkspace').then((m) => ({ default: m.WeekWorkspace })),
)
const RecipeEditor = lazyWithReload(() =>
  import('./RecipeEditor').then((m) => ({ default: m.RecipeEditor })),
)

interface RecipeManagerProps {
  user?: string | null
  isAdmin?: boolean
}

// --- MAIN COMPONENT ---
const RecipeManager: React.FC<RecipeManagerProps> = ({ user, isAdmin }) => {
  // Boot-time data (recipes, planned, family, user identity) now all come from a single
  // `GET /api/bootstrap` call — see PERFORMANCE-PLAN.md P6+P7. `user`/`isAdmin` are SSR defaults
  // from `[...path].astro` (which no longer blocks on Firestore — `user` is just the raw
  // `site_user` cookie value and `isAdmin` is a cheap cookie-derived best guess);
  // `useIdentityResolution` reconciles those placeholders with the Firestore-verified
  // `bootstrapUser` once it arrives, without ever flashing the wrong screen for a returning user.
  const weekOverlayOpen = useStore($weekOverlayOpen)
  const { activeWeekStart } = useStore(weekState)
  const { user: bootstrapUser } = useBootstrap()
  const { currentUser, isAdmin: computedIsAdmin } = useIdentityResolution({
    initialUser: user,
    initialIsAdmin: isAdmin,
    bootstrapUser,
  })

  const { recipes, setRecipes, loading, initialized, error, refreshRecipes, getBaseUrl } =
    useRecipes({ skipInitialFetch: true })

  // Sync server session with Firebase client SDK for Firestore subscriptions
  useFirebaseAuthSync()

  // Use the extracted family sync logic
  const { showFamilySetup, setShowFamilySetup, showSyncNotification, setShowSyncNotification } =
    useFamilySync()

  // Track last known family update timestamp for efficient sync
  const [lastKnownUpdate, setLastKnownUpdate] = useState<string | null>(null)

  // Background sync check for family changes (optimized with version stamp)
  useEffect(() => {
    if (loading) return

    const family = $currentFamily.get()
    if (!family) return

    // Initialize with current family's lastUpdated. Deferred a tick rather than set in the effect
    // body (react-hooks/set-state-in-effect), the same pattern as WeekWorkspace's stuck check.
    const initial =
      !lastKnownUpdate && family.lastUpdated
        ? setTimeout(() => setLastKnownUpdate(family.lastUpdated ?? null), 0)
        : undefined

    const checkForUpdates = async () => {
      try {
        // Only fetch the family document (1 read) to check the "flag"
        const res = await fetch('/protected/recipes/api/families/current')
        const data = await res.json()

        if (data.success && data.family?.lastUpdated) {
          const serverTimestamp = data.family.lastUpdated
          const localTimestamp = lastKnownUpdate

          // If timestamps differ, there are changes
          if (serverTimestamp !== localTimestamp) {
            setShowSyncNotification(true)
          }
        }
      } catch {
        // Ignore errors silently
      }
    }

    // Check every 30 seconds
    const interval = setInterval(checkForUpdates, 30000)
    return () => {
      clearTimeout(initial)
      clearInterval(interval)
    }
  }, [loading, lastKnownUpdate, setShowSyncNotification])

  // Use new Router Hook
  const {
    view,
    activeRecipeId,
    searchQuery: initialSearchQuery,
    setView,
    setRecipe,
    setSearch,
    setRoute,
  } = useRouter()

  const activeWeekPlanned = useStore(currentWeekRecipes)

  // Use the extracted context logic for source list and selected recipe
  const { selectedRecipe, sourceRecipes } = useRecipeContext(
    recipes,
    view,
    activeRecipeId,
    activeWeekPlanned,
  )

  // Hooks
  const {
    filtersOpen,
    setFiltersOpen,
    filters,
    setFilters,
    sort,
    setSort,
    searchQuery,
    setSearchQuery,
    processedRecipes,
  } = useFilteredRecipes(sourceRecipes, view)

  // Sync Router Search to Filter Hook
  useEffect(() => {
    if (initialSearchQuery !== searchQuery) {
      setSearchQuery(initialSearchQuery)
    }
  }, [initialSearchQuery, searchQuery, setSearchQuery])

  // Update Router when Filter Search changes (debounced by hook usually, but here direct)
  const handleSearchChange = (query: string) => {
    setSearchQuery(query)
    setSearch(query)
  }

  // Scroll Container Ref State & Broadcaster
  const { scrollContainer, setScrollContainer } = useScrollBroadcaster()

  const [isSearchMode, setIsSearchMode] = useState(false)

  // Mobile detection for contained scroll mode (fixes sticky headers with keyboard)
  const [isMobile, setIsMobile] = useState(false)
  const scrollContainerRef = useRef<HTMLDivElement>(null)

  // Asks before the Add/Edit sheet throws away typed work or a running import.
  const { setDirty: setEditorDirty, guardClose } = useDiscardGuard()
  const closeEditor = () => guardClose(() => setView('library'))
  const useContainedScroll = isSearchMode && isMobile

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768)
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // Visual Viewport logic for iOS Keyboard
  const [viewportHeight, setViewportHeight] = useState<number | undefined>(undefined)

  useEffect(() => {
    if (!useContainedScroll) {
      const reset = setTimeout(() => setViewportHeight(undefined), 0)
      return () => clearTimeout(reset)
    }

    const handleResize = () => {
      // Basic fallback
      let height = window.innerHeight

      // Robust Visual Viewport support for iOS
      if (window.visualViewport) {
        height = window.visualViewport.height
      }

      setViewportHeight(height)
    }

    // Initial check
    handleResize()

    // Listen to both window resize and visualViewport resize
    window.addEventListener('resize', handleResize)
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleResize)
      window.visualViewport.addEventListener('scroll', handleResize)
    }

    return () => {
      window.removeEventListener('resize', handleResize)
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', handleResize)
        window.visualViewport.removeEventListener('scroll', handleResize)
      }
    }
  }, [useContainedScroll])

  // Switch scroll container when entering/exiting contained scroll mode
  useEffect(() => {
    if (useContainedScroll && scrollContainerRef.current) {
      setScrollContainer(scrollContainerRef.current)
    } else {
      setScrollContainer(typeof window !== 'undefined' ? window : null)
    }
  }, [useContainedScroll, setScrollContainer])

  // Lock body scroll when in contained scroll mode (required for iOS Safari)
  // Uses position:fixed + top:-scrollY pattern to prevent page-jump on iOS.
  useEffect(() => {
    if (useContainedScroll) {
      const scrollY = window.scrollY
      document.body.style.overflow = 'hidden'
      document.body.style.position = 'fixed'
      document.body.style.top = `-${scrollY}px`
      document.body.style.width = '100%'
    } else {
      const scrollY = parseInt(document.body.style.top || '0', 10) * -1
      document.body.style.overflow = ''
      document.body.style.position = ''
      document.body.style.top = ''
      document.body.style.width = ''
      if (scrollY) window.scrollTo(0, scrollY)
    }
    return () => {
      const scrollY = parseInt(document.body.style.top || '0', 10) * -1
      document.body.style.overflow = ''
      document.body.style.position = ''
      document.body.style.top = ''
      document.body.style.width = ''
      if (scrollY) window.scrollTo(0, scrollY)
    }
  }, [useContainedScroll])

  const { saveRecipe, deleteRecipe } = useRecipeActions({
    recipes,
    setRecipes,
    getBaseUrl,
  })

  // Smart Suggestion State

  // Meal Planner State
  const [isCalendarOpen, setIsCalendarOpen] = useState(false)

  // Share State
  const [shareRecipe, setShareRecipe] = useState<Recipe | null>(null)

  // One-tap toggle: recipes are added to (or removed from) the active week — no day picker.
  const handleAddToWeek = async (recipeId: string) => {
    if (isPlannedForActiveWeek(recipeId)) {
      await removeRecipeFromWeek(recipeId)
      return
    }

    // A recipe has a single plan slot, so adding it here silently took it off the week it was
    // already on — usually this week's dinner, while someone planned next week. Ask first.
    // A plan left over from a past week isn't worth asking about.
    const activeWeek = weekState.get().activeWeekStart
    const currentWeek = format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd')
    const otherWeek = plannedWeekFor(recipeId)
    if (otherWeek && otherWeek !== activeWeek && otherWeek >= currentWeek) {
      const title = recipes.find((r) => r.id === recipeId)?.title ?? 'This recipe'
      const move = await confirm(
        `"${title}" is already planned for ${weekPhrase(otherWeek)}. A recipe can only be on one week at a time — move it to ${weekPhrase(activeWeek)}?`,
        'Move to another week?',
      )
      if (!move) return
    }
    await addRecipeToWeek(recipeId)
  }

  // `recipe` here comes straight from the library/week store, which since PERFORMANCE-PLAN.md P3
  // may be a slim list record (no `steps`/full `ingredients`). This dialog is reachable directly
  // from the library/week management sheets — bypassing RecipeDetail's own hydration gate — and
  // both the text share and PDF export (share-recipe.ts, RecipePdfDocument.tsx) read
  // `recipe.steps` unconditionally, so hydrate first if needed.
  const handleShareRecipe = async (recipe: Recipe) => {
    if (recipe.steps === undefined) {
      try {
        const res = await fetch(`${getBaseUrl()}api/recipes/${recipe.id}`, { cache: 'no-store' })
        if (res.ok) {
          const data = await res.json()
          if (data.recipe) {
            recipeActions.updateRecipe(data.recipe)
            setShareRecipe(data.recipe)
            return
          }
        }
      } catch (error) {
        console.warn('Failed to hydrate recipe before sharing:', error)
      }
    }
    setShareRecipe(recipe)
  }

  const family = useStore($currentFamily)

  // Listen for settings navigation from burger menu
  useEffect(() => {
    const handleNavigateToFamilySettings = () => {
      console.log('DEBUG: Navigate to Family Settings Triggered')
      setView('family-settings')
    }
    const handleNavigateToAdminDashboard = () => setView('admin-dashboard')

    window.addEventListener('navigate-to-family-settings', handleNavigateToFamilySettings)
    window.addEventListener('navigate-to-admin-dashboard', handleNavigateToAdminDashboard)

    const handleNavigateToInvite = () => setView('invite')

    window.addEventListener('navigate-to-invite', handleNavigateToInvite)

    return () => {
      window.removeEventListener('navigate-to-family-settings', handleNavigateToFamilySettings)
      window.removeEventListener('navigate-to-admin-dashboard', handleNavigateToAdminDashboard)
      window.removeEventListener('navigate-to-invite', handleNavigateToInvite)
    }
  }, [setView])

  // There is deliberately no "ghost recipe" cleanup here. One used to delete, on the server, any
  // planned meal missing from this phone's recipe list — but that list is a snapshot taken at
  // launch, so a recipe a family member had just imported and planned looked like a ghost, and
  // opening any recipe was enough to delete it from the shared week for both phones. Deleting a
  // recipe already unplans it (useRecipeActions), and a plan entry with no recipe simply isn't
  // rendered.

  // Actions & Handlers (Refactored to Hook)
  // Outstanding bulk photo imports. Drives the badge on Add, and the way through to the review
  // list. Polls only while something is actually being read (see useImports).
  const { summary: importSummary, refresh: refreshImports } = useImports(!!user)

  const { handleSaveRecipe, handleDeleteRecipe, handleUpdateRecipe } = useRecipeHandlers({
    setRecipes,
    saveRecipe,
    deleteRecipe,
    setRecipe,
    setView,
    selectedRecipe,
  })

  // --- RENDER ---

  return (
    <>
      <RecipeManagerView
        view={view}
        loading={loading}
        initialized={initialized}
        error={error}
        selectedRecipe={selectedRecipe}
        user={user ?? undefined}
        isAdmin={!!computedIsAdmin}
        handleUpdateRecipe={handleUpdateRecipe}
        handleSaveRecipe={handleSaveRecipe}
        handleDeleteRecipe={handleDeleteRecipe}
        handleAddToWeek={handleAddToWeek}
        refreshRecipes={refreshRecipes}
        setView={setView}
        setRoute={setRoute}
        family={family}
      >
        {/* Full-width Header Shell */}
        {!isSearchMode && (
          <RecipeHeader
            // A new recipe, explicitly: closing a recipe leaves its id in the route, and the
            // editor treats any active id as "edit this one" — so Add used to open the last
            // recipe viewed, in Edit mode, with the importer hidden.
            onAddRecipe={() => setRoute({ view: 'edit', activeRecipeId: null })}
            importsAwaitingReview={importSummary.needsReview}
          />
        )}

        <div
          data-search-mode={isSearchMode ? 'true' : undefined}
          data-scroll-mode={useContainedScroll ? 'contained' : undefined}
          ref={useContainedScroll ? scrollContainerRef : undefined}
          className={
            useContainedScroll
              ? 'fixed inset-0 z-40 mx-auto flex w-full max-w-2xl flex-col overflow-y-auto overscroll-contain bg-card text-foreground'
              : 'relative mx-auto flex min-h-full w-full max-w-2xl flex-col overflow-visible bg-card pt-header text-foreground'
          }
          style={
            useContainedScroll
              ? {
                  WebkitOverflowScrolling: 'touch',
                  height: viewportHeight ? `${viewportHeight}px` : '100%',
                }
              : undefined
          }
        >
          {view !== 'week' && (
            <RecipeFilters
              isOpen={filtersOpen}
              onClose={() => setFiltersOpen(false)}
              filters={filters}
              setFilters={setFilters}
              sort={sort}
              setSort={setSort}
              searchQuery={searchQuery}
              setSearchQuery={handleSearchChange}
            />
          )}

          {view !== 'week' && (
            <RecipeControlBar
              searchQuery={searchQuery}
              onSearchChange={handleSearchChange}
              onClearSearch={() => handleSearchChange('')}
              onOpenFilters={() => setFiltersOpen(true)}
              activeFilterCount={
                (filters.protein?.length || 0) +
                (filters.difficulty?.length || 0) +
                (filters.cuisine?.length || 0)
              }
              isSearchMode={isSearchMode}
              onSearchExpandedChange={setIsSearchMode}
              isContainedScroll={useContainedScroll}
            />
          )}

          <main className="relative flex-1 scroll-smooth pb-tab-bar">
            {view === 'library' && (
              <div className={useContainedScroll ? 'flex flex-col' : 'flex h-full flex-col'}>
                <div className={useContainedScroll ? '' : 'scrollbar-hide flex-1'}>
                  <RecipeLibrary
                    recipes={processedRecipes}
                    sort={sort}
                    onSelectRecipe={(r) => setRoute({ activeRecipeId: r.id, view: 'detail' })}
                    onToggleThisWeek={(id) => handleAddToWeek(id)}
                    hasSearch={!!searchQuery}
                    scrollContainer={scrollContainer}
                    onShare={handleShareRecipe}
                    isContainedScroll={useContainedScroll}
                    onOpenCalendar={() => setIsCalendarOpen(true)}
                  />
                </div>
              </div>
            )}

            {/* Week View with slide-up animation */}
            <AnimatePresence>
              {view === 'week' && (
                <LazyViewErrorBoundary>
                  <Suspense fallback={<ViewSkeleton variant="week" />}>
                    <WeekWorkspace
                      recipes={processedRecipes}
                      allRecipes={recipes}
                      onClose={() => setView('library')}
                      onMinimize={() => setView('library')}
                      onOpenCalendar={() => setIsCalendarOpen(true)}
                      onSelectRecipe={(r) => setRoute({ activeRecipeId: r.id, view: 'detail' })}
                      scrollContainer={scrollContainer}
                      onShare={handleShareRecipe}
                      initialTab="plan"
                      user={currentUser}
                    />
                  </Suspense>
                </LazyViewErrorBoundary>
              )}
            </AnimatePresence>
          </main>
        </div>
      </RecipeManagerView>

      {/* Primary Tab Bar — hidden on drilldown views, and while a week full screen is up */}
      {(view === 'library' || view === 'week') && !weekOverlayOpen && (
        <BottomTabBar
          activeTab={view === 'week' ? 'week' : 'library'}
          onTabChange={(tab) => setView(tab === 'week' ? 'week' : 'library')}
          weekLabel={weekTabLabel(activeWeekStart)}
        />
      )}

      {/* --- GLOBAL OVERLAYS (Outside View) --- */}

      <ResponsiveModal
        isOpen={view === 'edit'}
        onClose={closeEditor}
        title={selectedRecipe?.id ? 'Edit Recipe' : 'New Recipe'}
      >
        <LazyViewErrorBoundary>
          <Suspense fallback={<ViewSkeleton variant="form" />}>
            {/* The badge marks the Add button; this is the way through from it. Shown first so a
              user who came back for their imports doesn't have to hunt for them. */}
            {!selectedRecipe?.id && importSummary.needsReview > 0 && (
              <button
                type="button"
                onClick={() => setView('import-review')}
                className="mb-4 flex w-full cursor-pointer items-center gap-3 rounded-xl border border-primary/20 bg-primary/10 p-4 text-left transition-colors hover:bg-primary/15"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                  {importSummary.needsReview}
                </span>
                <span className="text-sm font-medium text-foreground">
                  {importSummary.needsReview === 1
                    ? 'An imported recipe is ready to check'
                    : 'Imported recipes are ready to check'}
                </span>
              </button>
            )}
            <RecipeEditor
              recipe={selectedRecipe || {}}
              onSave={handleSaveRecipe}
              onCancel={closeEditor}
              onDirtyChange={setEditorDirty}
              onDelete={handleDeleteRecipe}
              isEmbedded={true}
              onView={(id) => setRoute({ activeRecipeId: id, view: 'detail' })}
              onBatchQueued={() => {
                setView('library')
                void refreshImports()
              }}
            />
          </Suspense>
        </LazyViewErrorBoundary>
      </ResponsiveModal>

      {/* Meal Planner Modals */}
      <CalendarPicker isOpen={isCalendarOpen} onClose={() => setIsCalendarOpen(false)} />

      {/* Invitation Modal - DEPRECATED: Now handled in FamilyManagementView */}

      {/* Family Setup Modal */}
      <FamilySetup
        open={showFamilySetup}
        onComplete={() => {
          setShowFamilySetup(false)
          // Reload family data after setup
          fetch('/protected/recipes/api/families/current')
            .then((res) => res.json())
            .then((data) => {
              if (data.success) {
                familyActions.setFamily(data.family)
                familyActions.setMembers(data.members || [])
              }
            })
            .catch((err) => console.error('Failed to reload family:', err))
        }}
      />

      {/* Family Sync Notification Toast */}
      <AnimatePresence>
        {showSyncNotification && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
            className="fixed bottom-[calc(var(--tab-bar-height)+env(safe-area-inset-bottom)+0.5rem)] left-1/2 z-50 -translate-x-1/2 transform"
          >
            <div className="flex items-center gap-3 rounded-full bg-primary px-4 py-3 text-primary-foreground shadow-lg">
              <span className="text-sm font-medium">Family updates available</span>
              <button
                onClick={async () => {
                  setShowSyncNotification(false)
                  // Reload week data and update timestamp
                  try {
                    // First get the new timestamp
                    const familyRes = await fetch('/protected/recipes/api/families/current')
                    const familyData = await familyRes.json()
                    if (familyData.success && familyData.family?.lastUpdated) {
                      setLastKnownUpdate(familyData.family.lastUpdated)
                    }

                    // Then fetch the full week data
                    const res = await fetch('/protected/recipes/api/week/planned')
                    const data = await res.json()
                    if (data.success && data.planned) {
                      data.planned.forEach((item: FamilyRecipeData) => {
                        familyActions.setRecipeFamilyData(item.id, item)
                      })
                    }
                  } catch (e) {
                    console.error('Failed to refresh:', e)
                  }
                }}
                className="rounded-full bg-primary-foreground/20 px-3 py-1 text-xs font-bold hover:bg-primary-foreground/30"
              >
                Refresh
              </button>
              <button
                onClick={() => setShowSyncNotification(false)}
                className="ml-1 text-primary-foreground/70 hover:text-primary-foreground"
              >
                ✕
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Share Recipe Dialog */}
      <ShareRecipeDialog
        recipe={shareRecipe}
        open={!!shareRecipe}
        onOpenChange={(open: boolean) => !open && setShareRecipe(null)}
      />
    </>
  )
}

export default RecipeManager
