export const id = 'dsh-marklens'
export const locale = 'markLens'

// rc.1 only mounts the dock for non-empty conversations. The hero's own
// session-scoped list covers drafts before the first message has been sent.
export const seats = {
  editor: { name: 'sidebar.right.pane.tab', key: id, locale },
  title: { name: 'sidebar.right.pane.tab.title', key: id, locale },
  file: { name: 'sidebar.right.tab.document.actions', id, order: 5, locale },
  dock: { name: 'conversation.composer.dock', id, order: 35, locale },
  hero: { name: 'conversation.hero.options', id, order: 35, locale },
} as const
