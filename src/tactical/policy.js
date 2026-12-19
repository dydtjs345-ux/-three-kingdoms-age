// Battle-local decisions only. This policy cannot recruit, march, or declare war.
export function commandBattle(engine, battle, stars) {
  for (const f of engine.formations) {
    if (!f.alive || f.manualOrder || f.routed) continue;
    const c = battle.sides[f.side].commander;
    const skill = c.tactics + c.command + stars(c) * 5;
    if (engine.time < (f.nextDecision || 0)) continue;
    const cautious = c.personality === "신중";
    const bold = c.personality === "대담";
    const stubborn = c.personality === "완고";
    f.nextDecision =
      engine.time +
      Math.max(0.5, 4 - skill / 70) +
      (cautious ? 0.3 : stubborn ? 0.2 : 0);
    const enemies = engine
      .observe(f.side)
      .formations.filter((g) => g.side !== f.side && g.alive && !g.routed);
    const score = (g) =>
      Math.hypot(f.x - g.x, f.y - g.y) +
      (c.tactics > 70 && f.cavalry && ["spear", "heavy"].includes(g.role)
        ? 250
        : 0) -
      (c.tactics > 70 && f.cavalry && g.role === "archer" ? 200 : 0);
    enemies.sort((a, b) => score(a) - score(b) || a.id - b.id);
    const target =
      (stubborn && enemies.find((g) => g.id === f.order.target)) || enemies[0];
    f.decisionCount = (f.decisionCount || 0) + 1;
    battle.decisions.push([
      engine.tick,
      f.campaignUnit,
      c.tactics > 70 ? "adapt" : "nearest",
      target?.id,
    ]);
    if (battle.decisions.length > 400) battle.decisions.shift();
    const record = (type, extra = {}) => {
      const result = engine.commander(f.side, {
        id: f.id,
        type,
        source: "auto",
        ...extra,
      });
      if (!result.ok) return false;
      battle.decisions.push([
        engine.tick,
        f.campaignUnit,
        type,
        target?.campaignUnit ?? target?.id,
      ]);
      if (battle.decisions.length > 400) battle.decisions.shift();
      return true;
    };
    if (f.reserve) {
      const line = engine.formations.filter(
        (g) => g.side === f.side && !g.reserve,
      );
      if (
        engine.time >= (c.command + stars(c) * 2 > 70 ? 9 : 18) ||
        line.every((g) => !g.alive || g.routed)
      )
        record("deploy-reserve");
      continue;
    }
    if (!target) {
      const routed = engine.formations.find(
        (g) => g.side !== f.side && g.alive && g.routed,
      );
      if (routed) record("pursuit", { target: routed.id });
      continue;
    }
    const d = Math.hypot(f.x - target.x, f.y - target.y);
    if (f.cavalry && ["runup", "contact", "disengage"].includes(f.chargePhase))
      continue;
    if (
      f.order.type === "flank" &&
      !f.inContact &&
      enemies.some((g) => g.id === f.order.target)
    )
      continue;
    if (c.command > 65 && f.fatigue > 0.75) record("regroup");
    else if (
      f.ranged &&
      f.ammo > 0 &&
      d < (f.rangedRange || 365) * 0.85 &&
      d > 135
    )
      record(cautious ? "defend" : "hold");
    else if (
      f.cavalry &&
      !f.ranged &&
      !f.spentCharge &&
      d < (bold ? 480 : 380) &&
      d > 95
    )
      record("charge", { target: target.id });
    else if (f.cavalry && c.tactics > 70 && d > 420 && !f.flankAttempted) {
      if (
        record(f.y < target.y ? "flank-left" : "flank-right", {
          target: target.id,
        })
      )
        f.flankAttempted = true;
    } else if (cautious && f.inContact && f.morale < 0.4 && f.fatigue > 0.5)
      record("withdraw");
    else if (f.order.intent !== "assault" || f.order.target !== target.id)
      record("assault", { target: target.id });
  }
}
