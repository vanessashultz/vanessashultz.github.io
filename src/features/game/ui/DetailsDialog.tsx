import { useEffect, useRef } from 'react'
import { useStore } from '@/shared/lib/store'
import { CloseIcon } from '@/shared/ui/icons'
import { ExperienceDetails } from '@/shared/ui/ExperienceDetails'
import { StoryDetails } from '@/shared/ui/StoryDetails'
import { planets } from '../planets'
import { actions, type GameStore } from '../store'

/** The full write-up behind an outpost. The ship holds still while it's open. */
export function DetailsDialog({ store }: { store: GameStore }) {
  const detailsId = useStore(store, (s) => s.detailsId)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const details = planets.flatMap((p) => p.outposts).find((o) => o.id === detailsId)?.details

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (details && !dialog.open) dialog.showModal()
    if (!details && dialog.open) dialog.close()
  }, [details])

  return (
    <dialog
      ref={dialogRef}
      onClose={() => actions.closeDetails(store)}
      // The native dialog is centered over the viewport; its own box is the
      // readable panel, while clicks outside that box land on the backdrop.
      onClick={(event) => {
        if (event.target === event.currentTarget) actions.closeDetails(store)
      }}
      onCancel={(event) => {
        event.preventDefault()
        actions.closeDetails(store)
      }}
      className="m-auto max-h-[85vh] w-[min(36rem,calc(100vw-2rem))] overflow-y-auto rounded-3xl p-0 text-fg glass backdrop:bg-ink/60 backdrop:backdrop-blur-sm"
    >
      <div className="p-6 sm:p-8">
        <button
          type="button"
          aria-label="Close details"
          onClick={() => actions.closeDetails(store)}
          className="float-right -mt-2 -mr-2 grid size-9 place-items-center rounded-full text-fg-muted transition-colors hover:bg-white/10 hover:text-fg"
        >
          <CloseIcon />
        </button>
        {details?.kind === 'experience' && (
          <ExperienceDetails experience={details.experience} as="h2" />
        )}
        {details?.kind === 'story' && <StoryDetails beat={details.beat} as="h2" />}
      </div>
    </dialog>
  )
}
