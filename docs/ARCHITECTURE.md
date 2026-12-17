# Architecture and compatibility

The Host entry is intentionally empty. An insert-only Cordis patch activates one Web client module. esbuild bundles the TypeScript sources into the checked-in lazy module factory; only React comes from DSH. No second app root, filesystem writer, server, agent tool or runtime npm dependency is required.

| Boundary | Responsibility |
|---|---|
| `src/client.tsx` | Optional `contextMenus` image contributor; `sidebar.right.tab.document.actions` file action; `conversation.composer.dock` and `conversation.hero.options` library. Uses the `sidebar.right.pane.tab` body/title slots, `keepMounted` and a deterministic `openContent` key. |
| `src/integrations/dsh` | Session checks, read policy, draft job ownership beyond tab unmount, close/refresh safeguards and retry state. |
| `src/core`, `src/canvas` | Immutable content history, stable high-water IDs, source-pixel geometry and separate viewport. Paths and numbered badges share a painter. Only the interactive surface renders handles, pending vertices and selection. |
| `src/components` | Controlled inline note and linked list, scoped shortcuts, preview, copy and download. No comments rendered into guide pixels. |
| `src/persistence` | Read bytes using the authorized workspace API, local image URL or retained composer attachment. SHA-256 via Web Crypto or a tested HTTP fallback. Store image, edits and small listing row together, validate schema before reuse. |
| `src/export` | Per-shape localized protocol, image admission checks and single-use guarded composer operation. |

## DSH contract

Baseline: npm installation `@deepseek-ai/dsh@0.3.0-rc.1`. The manifest range `^0.3.0-rc.1` does not certify every release. Recheck the sidebar-right registry/service and slots, conversation session props, file access API and composer controller on every target version. Do not bypass a version gate.

Source addresses use `sessionId` plus SHA-256. The digest is of encoded bytes, not visual similarity. Opening a matching address reveals the editor in this session. Tab numbers can repeat across sessions: close protection uses the pair of session ID and tab ID. Closing a transient tab does not delete the local draft. Sidebar explicit removal supports synchronous cleanup in rc.1; cancellation uses the documented throw-to-preserve behavior. Tab disposal and browser termination do not wait for async writes.

The conversation controller's `createDrafts`, `resolveDraftAttachments` and `releaseDraftAttachments` are concrete methods rather than guarantees of `IConversation`. The code checks capabilities and avoids replacing editor contents. It compares the retained session binding, input hub, editor revision, and ordered attachment IDs before committing. Only new images are allocated. If a later step refuses, the adapter removes new IDs and releases descriptors when possible. It cannot retract host uploads or roll back a send already locked by the host. Text insertion uses `requestDraftInitialization` with `whenDraftExists: 'append'`. No send operation is invoked.

## Release process

CI builds with Node 22 and 24 and checks the committed browser artifact and archive. A beta is not a release tag. Only publish after the manual matrix passes on an authorized test profile. Record the repository URL once assigned; do not ship an invented URL or maintainer identity.
