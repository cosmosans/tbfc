import {showStudioIdent} from './studioIdent';
import {shouldPlayStudioIdent} from './startupPolicy';

// Defer the game itself so no loading screen, menu music, or feed appears first.
if (shouldPlayStudioIdent(location.search, history.state)) {
  try { await showStudioIdent(); }
  catch (error) { console.warn('Studio ident unavailable; continuing startup.', error); }
}
await import('./main');
