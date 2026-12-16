import * as React from 'react'
import type { Limits } from './export/limits'
import type { Original, Source, T } from './core/types'
import { Controller, type Host, images, kind, supported } from './integrations/dsh/controller'
import { Editor } from './components/Editor'
import { dictionaries } from './i18n'
import css from './components/marklens.css'

const id = 'dsh-marklens'
const locale = 'markLens'
type Common = { sessionId: string; t: T }
type Content = { key: string; original: Original }
type Page = Common & {
  useAccess: (key: string) => boolean
  useProjection: (key: 'imageLimits') => Limits | undefined
  useTabInfo: () => {
    tab: { id: string; signal: AbortSignal; visible: boolean; navigation: { params?: Content } }
  }
}
type Composer = Common & {
  useInput: (pick: (state: { attachmentIds: readonly string[] }) => readonly string[]) => readonly string[]
}

function Logo() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M11 4H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h2v3l4-3h7a2 2 0 0 0 2-2v-5M10 14l1-4 8-8 3 3-8 8zM17 4l3 3" />
    </svg>
  )
}

export default {
  inject: [
    'slots',
    'locale',
    'sessions',
    'conversation',
    'sidebarRight',
    'sidebarRightTabs',
    'remote',
    'remote.workspaceFiles',
  ],
  apply(ctx: Host) {
    const controller = new Controller(ctx)
    ctx.effect(() => ctx.locale.register(locale, dictionaries))
    const t = ctx.locale.bind(locale)
    ctx.effect(() => {
      window.addEventListener('pagehide', controller.flushAll)
      window.addEventListener('beforeunload', controller.beforeUnload)
      return () => {
        window.removeEventListener('pagehide', controller.flushAll)
        window.removeEventListener('beforeunload', controller.beforeUnload)
        controller.dispose()
      }
    })
    ctx.effect(() =>
      ctx.sidebarRightTabs.register({ id, kind, multiple: true, keepMounted: true, title: () => 'MarkLens' }),
    )
    if (ctx.sidebarRight.registerCloseHandler) {
      ctx.effect(() =>
        ctx.sidebarRight.registerCloseHandler!(kind, (_sessionId, tab) => {
          const notice = controller.closeNotice(tab.id)
          // rc.1 preserves the tab when synchronous cleanup refuses removal.
          if (notice && !window.confirm(`${t(notice)}\n${t('confirmClose')}`)) throw new Error(t('unsaved'))
        }),
      )
    }
    function slot<P>(name: string, options: object, component: React.ComponentType<P>) {
      ctx.effect(() =>
        ctx.slots.inject(name, () => ctx.slots.register({ name, locale, ...options }, component)),
      )
    }
    slot(
      'sidebar.right.pane.tab',
      { key: id },
      function PageBody({ sessionId, useTabInfo, useAccess, useProjection, t }: Page) {
        const prompt = useAccess('session/prompt'),
          upload = useAccess('fileUploads/upload'),
          limits = useProjection('imageLimits')
        const access = React.useMemo(() => ({ prompt, upload, limits }), [prompt, upload, limits])
        const { tab } = useTabInfo()
        const content = tab.navigation.params
        if (!content || sessionId !== content.original?.sessionId) return <p role="alert">{t('loadError')}</p>
        return (
          <div className="ml ml-shell">
            <style>{css}</style>
            <Editor
              access={access}
              tabId={tab.id}
              key={content.key}
              controller={controller}
              original={content.original}
              docKey={content.key}
              t={t}
              signal={tab.signal}
              visible={tab.visible}
            />
          </div>
        )
      },
    )
    slot('sidebar.right.pane.tab.title', { key: id }, function TabTitle({ useTabInfo }: Page) {
      const name = useTabInfo().tab.navigation.params?.original?.name
      return (
        <>
          <Logo />
          <span title={name}>{name || 'MarkLens'}</span>
        </>
      )
    })
    function launch(source: Source) {
      // Failure feedback is session-scoped in the composer; menu callers
      // additionally get DSH's own failure label from their rejected action.
      void controller.open(source).catch(() => ctx.get('contextMenus')?.notify(t('openError'), false))
    }
    slot(
      'sidebar.right.tab.document.actions',
      { id, order: 5 },
      function FileAction({ sessionId, absolutePath, t }: Common & { absolutePath: string }) {
        if (!supported({ path: absolutePath })) return null
        const name = absolutePath.split(/[\\/]/).pop() || 'image'
        return (
          <span className="ml">
            <style>{css}</style>
            <button
              type="button"
              title={t('open')}
              aria-label={t('open')}
              onClick={() => launch({ sessionId, path: absolutePath, name })}
            >
              <Logo />
            </button>
          </span>
        )
      },
    )
    ctx.inject(['contextMenus'], (child) => {
      child.effect(() =>
        child.contextMenus.register({
          id,
          target: 'image',
          order: 90,
          resolve(target: Partial<Source>) {
            const sessionId = target.sessionId ?? ctx.sidebarRight.mounted.getSnapshot()
            if (!sessionId || !supported(target)) return []
            const name = target.name ?? target.path?.split(/[\\/]/).pop() ?? 'image'
            return [
              {
                id: 'annotate',
                label: t('open'),
                failureLabel: t('openError'),
                run: () => controller.open({ ...target, sessionId, name }),
              },
            ]
          },
        }),
      )
    })
    slot(
      'conversation.composer.dock',
      { id, order: 35 },
      function Dock({ sessionId, t, useInput }: Composer) {
        const ids = useInput((s) => s.attachmentIds)
        const attachments = images(ctx, ids)
        const state = React.useSyncExternalStore(controller.subscribe, () => controller.state(sessionId))
        const [expanded, expand] = React.useState(false)
        React.useEffect(() => {
          expand(false)
          void controller.refresh(sessionId)
        }, [sessionId])
        if (
          !attachments.length &&
          !state.saved.length &&
          !state.pending &&
          !state.error &&
          !state.unavailable
        )
          return null
        return (
          <div className="ml ml-dock">
            <style>{css}</style>
            <div className="ml-row">
              <button
                type="button"
                aria-expanded={expanded}
                title={t('library')}
                onClick={() => {
                  expand(!expanded)
                  if (!expanded) void controller.refresh(sessionId)
                }}
              >
                <Logo /> MarkLens · {t('library')} ({attachments.length + state.saved.length}){' '}
                {expanded ? '⌃' : '⌄'}
              </button>
              {state.unavailable && (
                <button type="button" onClick={() => void controller.refresh(sessionId)}>
                  {t('recoverError')} · {t('retry')}
                </button>
              )}
              {state.pending > 0 && <progress aria-label={t('loading')} />}
              {state.error && (
                <button
                  type="button"
                  role="alert"
                  onClick={() => controller.update(sessionId, { error: '' })}
                >
                  {t(state.error)} ×
                </button>
              )}
            </div>
            {expanded && (
              <div className="ml-library">
                {attachments.map((a) => (
                  <button
                    type="button"
                    key={a.id}
                    onClick={() => {
                      expand(false)
                      launch({ sessionId, draftId: a.id, url: a.previewUrl, name: a.file.name })
                    }}
                  >
                    <img src={a.previewUrl} alt="" width={26} height={26} />
                    <span className="ml-name">{a.file.name}</span>
                    {t('annotate')}
                  </button>
                ))}
                {state.saved.map((s) => (
                  <div key={s.key} className="ml-row">
                    <button
                      type="button"
                      className="ml-grow"
                      onClick={() => {
                        expand(false)
                        launch({ sessionId, key: s.key, name: s.name })
                      }}
                    >
                      <span className="ml-name">{s.name}</span>
                      <small>
                        {s.count} · {new Date(s.updated).toLocaleString()}
                      </small>
                      {controller.status(s.key) === 'storageError' && t('unsaved')}
                    </button>
                    <button
                      type="button"
                      title={t('deleteDraft')}
                      aria-label={`${t('deleteDraft')} ${s.name}`}
                      onClick={() => {
                        if (
                          window.confirm(
                            `${t(controller.isTemporary(s.key) ? 'deleteTemporary' : 'deleteDraft')}\n${s.name}`,
                          )
                        )
                          void controller.discard(sessionId, s.key)
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      },
    )
  },
}
