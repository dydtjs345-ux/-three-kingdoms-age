// Temporary development rule: autonomous military AI is off in every campaign,
// including old war saves. No saved setting can re-enable it.
// Keep real corps/troop records; cancel orders, never hide sprites or delete men.
export function stopAIMilitaryOrders(w) {
  let canceled = 0;
  for (const a of w.armies) {
    if (a.owner === w.player) continue;
    if (a.order || a.rallyPoint || a.continueRoute) canceled++;
    a.order = null;
    a.rallyPoint = null;
    delete a.continueRoute;
  }
  for (const s of w.settlements)
    if (s.siege && s.siege.owner !== w.player) {
      s.siege = null;
      canceled++;
    }
  return canceled;
}
