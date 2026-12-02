// 🔌 PMO: portfolio upkeep (stale projects, open decisions, recent activity).
//
// The page is called "PMO" on screen. Its id, feature key and URL stay `admin` (it was called
// "Admin" until Dec 2026), so saved links and saved access grants keep working. It is not the
// administrator console: Editors (project owners) open it by default. Administrator-only work
// lives on the Access page and behind the server's admin routes.

import { Icon, type ModuleManifest } from '@sdk'

export const manifest: ModuleManifest = {
  id: 'admin',
  title: 'PMO',
  description: 'Stale projects, the decision list, recent activity and sync status.',
  icon: Icon.Clipboard,
  navOrder: 60,
  // Replaced the old Reports view; a fresh key so grants made for Reports
  // don't carry over to a page built for the PMO.
  features: [{ key: 'admin', label: 'PMO page', defaultRoles: ['admin', 'editor'] }],
  requires: 'admin',
  redirects: {
    // Links saved before the Reports page became Admin.
    reports: (location) =>
      location.params.report === 'pillar-one-pager'
        ? { module: 'onepager', params: { pillar: location.params.pillar } }
        : { module: 'admin' },
  },
  load: () => import('./entry'),
}
