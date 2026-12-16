export default function plugin(React, Editor, adapter, dictionaries, id) {
  const h = React.createElement
  const locale = 'imageAnnotator'
  const kind = 'image-annotator'
  return {
    inject: ['slots', 'locale', 'sessions', 'conversation', 'sidebarRight', 'sidebarRightTabs'],
    apply(ctx) {
      ctx.effect(() => ctx.locale.register(locale, dictionaries))
      const t = ctx.locale.bind(locale)
      const current = () => ctx.sidebarRight.mounted.getSnapshot()
      function open(source) {
        if (!source.sessionId || current() !== source.sessionId) throw new Error('stale')
        ctx.sidebarRight.openContent(kind, source)
      }
      ctx.effect(() => ctx.sidebarRightTabs.register({
        id, kind, multiple: true, keepMounted: true, title: () => t('title'),
      }))
      function slot(name, options, component) {
        ctx.effect(() => ctx.slots.inject(name, () => ctx.slots.register({ name, locale, ...options }, component)))
      }
      slot('sidebar.right.pane.tab', { key: id }, ({ useTabInfo, sessionId, t }) => {
        const { tab } = useTabInfo()
        return h(Editor, { key: tab.id, source: tab.navigation.params, signal: tab.signal, ctx, sessionId, t })
      })
      slot('sidebar.right.tab.document.actions', { id, order: 5 }, ({ absolutePath, sessionId, t }) => {
        if (!adapter.supported({ path: absolutePath })) return null
        const title = t('open')
        return h('button', {
          type: 'button', title, 'aria-label': title,
          style: { cursor: 'pointer', display: 'grid', placeItems: 'center', width: 28, height: 28,
            borderRadius: 7, color: 'var(--dsw-alias-label-secondary)', background: 'transparent', border: 0 },
          onClick: () => {
            try { open({ sessionId, path: absolutePath }) }
            catch { ctx.get('contextMenus')?.notify(t('openError'), false) }
          },
        }, h('svg', { width: 17, height: 17, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
          strokeWidth: 1.8, strokeLinejoin: 'round', strokeLinecap: 'round', 'aria-hidden': true },
        h('path', { d: 'M11 4H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h2v3l4-3h7a2 2 0 0 0 2-2v-5M10 14l1-4 8-8 3 3-8 8zM17 4l3 3' })))
      })
      ctx.inject(['contextMenus'], child => {
        child.effect(() => child.contextMenus.register({
          id, target: 'image', order: 90,
          resolve(target) {
            const sessionId = target.sessionId ?? current()
            if (!sessionId || !adapter.supported(target)) return []
            return [{ id: 'annotate', label: t('open'), failureLabel: t('openError'),
              run: () => open({ ...target, sessionId }) }]
          },
        }))
      })
    },
  }
}
