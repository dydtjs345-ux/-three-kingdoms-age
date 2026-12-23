import { FACTIONS } from "./data.js?v=0.7.0";
import {
  courtLifeView,
  courtLifeCommand,
  initializeCourtLife,
} from "./court-life.js?v=0.8.0";
import { portraitFor } from "./portraits.js?v=0.8.0";
import { autonomyView, initializeAutonomy } from "./autonomy.js?v=0.8.0";
import { governmentView } from "./governance-view.js?v=0.7.0";
import {
  initializeGovernance,
  GOV_OFFICES,
} from "./governance-state.js?v=0.7.0";
import { governanceCommand } from "./governance-commands.js?v=0.7.0";
import { effectiveSkills, TRAIT_BY_ID } from "./people-rules.js?v=0.7.0";
import { opinion } from "./people-life.js?v=0.7.0";
import { canManage } from "./world.js?v=0.7.0";
import {
  canAppointAdministrator,
  appointAdministrator,
  sovereign,
} from "./hierarchy.js?v=0.7.0";
import { transferEstateFunds } from "./economy.js?v=0.7.0";
import { dispatchCampaignCommand } from "./people-politics.js?v=0.7.0";
import {
  visibleEncounter,
  visibleJournal,
} from "./campaign-encounters.js?v=0.7.0";
import { estateSnapshot } from "./integration.js?v=0.7.0";

export const COURT_INTERFACE_VERSION = 1;
const fail = (error) => ({ ok: false, error });
const rankNames = {
  king: "국왕",
  governor: "지방 통치관",
  castellan: "성주",
  administrator: "관리자",
  commander: "무장",
  formerKing: "전임 국왕",
};

// Whitelist projections: never send the campaign's secrets, hidden parentage,
// event queues or RNG to a view. Portraits are fictional presentation art only.
export function courtSnapshot(
  w,
  {
    personId = w.player,
    estateId,
    query = "",
    page = 0,
    candidateQuery = "",
  } = {},
) {
  const index = new Map(w.characters.map((c) => [c.id, c]));
  const summary = (id) => {
    const c = index.get(id);
    return c
      ? {
          id: c.id,
          name: c.name,
          alive: c.alive,
          age: c.age,
          nationId: c.faction,
          nationName:
            FACTIONS.find((f) => f.id === c.faction)?.name || c.faction,
          rank: rankNames[c.officeType] || "인물",
          dynasty:
            w.dynasties.find((d) => d.id === c.dynastyId)?.name || c.dynastyId,
          portrait: w.courtLife
            ? portraitFor(w, c).url
            : `./assets/ui-council/art/portrait-${(c.sex === "f" ? [2, 5, 8] : [1, 3, 6, 7])[[...c.id].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 0) % (c.sex === "f" ? 3 : 4)]}.webp`,
          portraitInfo: w.courtLife ? portraitFor(w, c) : null,
        }
      : null;
  };
  const c = index.get(personId) || index.get(w.player),
    player = index.get(w.player);
  const ids = (list) => [...new Set(list || [])].map(summary).filter(Boolean);
  const offices = (w.offices || [])
    .filter((o) => o.holder === c.id && o.jurisdiction?.length)
    .map((o) => ({
      id: o.id,
      type: o.type,
      name: rankNames[o.type] || o.type,
      nationId: o.nationId,
      jurisdiction: o.jurisdiction.map(
        (id) =>
          w.settlements.find((s) => s.id === id)?.name ||
          w.regions.find((p) => p.id === id)?.name ||
          FACTIONS.find((f) => f.id === id)?.name ||
          id,
      ),
    }));
  for (const court of Object.values(w.governance?.courts || {}))
    for (const definition of GOV_OFFICES) {
      const slot = court.offices[definition.id];
      if (slot.holder === c.id)
        offices.push({
          id: slot.id,
          type: "central-portfolio",
          name: definition.name,
          nationId: c.faction,
          jurisdiction: [
            `${index.get(court.actorId)?.name || court.actorId} 궁정`,
          ],
        });
    }
  const selected =
    w.settlements.find((s) => s.id === estateId) ||
    w.settlements.find((s) => canManage(w, w.player, s)) ||
    w.settlements[0];
  const province = w.regions.find((p) => p.id === selected.regionId);
  const nationId = index.get(selected.owner)?.faction;
  const roles = [
    ["king", "국왕", sovereign(w, nationId)],
    ["governor", "지방 통치관", province?.governor],
    ["castellan", "성주", selected.castellanId],
    ["administrator", "현지 관리자", selected.administrator],
  ].map(([id, name, holder]) => ({
    id: `${id}:${id === "king" ? nationId : id === "governor" ? province?.id : selected.id}`,
    name,
    holder: summary(holder),
  }));
  const related = w.characters.filter(
    (x) =>
      x.id !== c.id &&
      (x.liege === c.id ||
        c.liege === x.id ||
        w.relations[`${c.id}>${x.id}`] !== undefined ||
        w.relations[`${x.id}>${c.id}`] !== undefined),
  );
  const q = query.trim().toLocaleLowerCase();
  const matches = w.characters.filter(
    (x) =>
      (!q || `${x.name} ${x.id}`.toLocaleLowerCase().includes(q)) &&
      (q || x.faction === player.faction),
  );
  const pages = Math.max(1, Math.ceil(matches.length / 30)),
    current = Math.max(
      0,
      Math.min(pages - 1, Number.isInteger(page) ? page : 0),
    );
  const e = estateSnapshot(w, selected.id);
  const candidates = w.characters.filter(
    (x) =>
      x.alive &&
      x.age >= 18 &&
      x.faction === nationId &&
      (!candidateQuery ||
        `${x.name} ${x.id}`
          .toLocaleLowerCase()
          .includes(candidateQuery.toLocaleLowerCase())),
  );
  return {
    interfaceVersion: COURT_INTERFACE_VERSION,
    government: governmentView(w, selected.id, w.player, candidateQuery),
    player: summary(w.player),
    turn: w.turn,
    date: { year: w.year, month: w.month },
    sequence: w.courtCommands?.sequence || 0,
    counts: {
      people: w.characters.length,
      living: w.characters.filter((c) => c.alive).length,
      nations: w.countries.length,
      provinces: w.regions.length,
      cities: w.settlements.length,
      villages: (w.villages || []).length,
    },
    person: {
      ...summary(c.id),
      treasury: c.treasury,
      stress: c.stress || 0,
      loyalty: c.loyalty ?? null,
      legitimacy: c.legitimacy ?? null,
      influence: c.influence || 0,
      experience: c.experience || 0,
      skills: w.people ? effectiveSkills(w, c) : {},
      offices,
      titles: w.titles
        .filter((t) => t.holder === c.id)
        .map((t) => ({
          id: t.id,
          name:
            t.name ||
            (w.settlements.find((s) => s.id === t.settlement)?.name
              ? `${w.settlements.find((s) => s.id === t.settlement).name} 작위`
              : t.rank || t.id),
        })),
      traits: (c.traits || []).map((id) => ({
        id,
        name: TRAIT_BY_ID[id]?.name || id,
        description: TRAIT_BY_ID[id]?.description || "기존 저장의 특성",
        icon: TRAIT_BY_ID[id] ? `./assets/ui-council/icons/${id}.svg` : null,
      })),
      family: {
        parents: ids(c.parents),
        grandparents: ids(
          (c.parents || []).flatMap((id) => index.get(id)?.parents || []),
        ),
        spouses: ids(c.spouses),
        children: ids(c.children),
        siblings: ids(
          w.characters
            .filter(
              (x) =>
                x.id !== c.id &&
                (c.parents || []).some((id) => x.parents?.includes(id)),
            )
            .map((x) => x.id),
        ),
        heir: summary(c.designatedHeir),
      },
      liege: summary(c.liege),
      relations: related.map((x) => ({
        ...summary(x.id),
        outgoing: w.people
          ? opinion(w, c.id, x.id)
          : w.relations[`${c.id}>${x.id}`] || 0,
        incoming: w.people
          ? opinion(w, x.id, c.id)
          : w.relations[`${x.id}>${c.id}`] || 0,
        bond:
          x.liege === c.id
            ? "직속 봉신"
            : c.liege === x.id
              ? "직속 주군"
              : "인물 관계",
      })),
    },
    directory: {
      query,
      page: current,
      pages,
      total: matches.length,
      people: matches
        .slice(current * 30, (current + 1) * 30)
        .map((c) => summary(c.id)),
    },
    estate: {
      ...e,
      name: selected.name,
      provinceName: province?.name || selected.regionId,
      nationName: FACTIONS.find((f) => f.id === nationId)?.name || nationId,
      owner: summary(selected.owner),
      administrator: summary(selected.administrator),
      manageable: !!canManage(w, w.player, selected),
      appointable: canAppointAdministrator(w, w.player, selected.id),
      queue: selected.queue
        ? {
            type: selected.queue.type || selected.queue.kind,
            remaining: selected.queue.remaining,
          }
        : null,
      history: { ...selected.history },
    },
    estates: w.settlements
      .filter((s) => canManage(w, w.player, s))
      .map((s) => ({ id: s.id, name: s.name })),
    roles,
    appointeeCount: candidates.length,
    appointees: candidates.slice(0, 80).map((x) => ({
      ...summary(x.id),
      stewardship: w.people ? effectiveSkills(w, x).stewardship : x.logistics,
    })),
    pending: w.people ? visibleEncounter(w) : null,
    journal: w.people
      ? visibleJournal(w).map((r) => ({
          id: r.id,
          title: r.title,
          text: r.text,
          turn: r.turn,
        }))
      : [],
    privateCourt: courtLifeView(w, selected.id, { query: candidateQuery }),
    autonomy: autonomyView(w),
    factions: (w.people?.factions || [])
      .filter((f) => f.active && f.nationId === player.faction)
      .map((f) => ({
        id: f.id,
        goal: f.goal,
        leader: summary(f.leaderId),
        members: f.members.length,
      })),
  };
}

// The shell submits intentions, never projected totals or arbitrary engine code.
// A monotonic saved sequence rejects every old successful command, including after
// reload; the short-lived revision rejects a confirmation based on a stale view.
export function executeCourtIntent(w, intent, revision) {
  if (!w.people || !w.characters.find((c) => c.id === w.player)?.alive)
    return fail("생존한 캠페인 인물이 필요합니다.");
  if (intent.actorId !== w.player)
    return fail("현재 플레이어의 명령만 제출할 수 있습니다.");
  if (
    !Number.isSafeInteger(intent.sequence) ||
    intent.sequence !== (w.courtCommands?.sequence || 0) + 1
  )
    return fail("이미 처리했거나 순서가 지난 명령입니다.");
  if (
    intent.commandId !== `court:${w.player}:${intent.sequence}` ||
    intent.expectedRevision !== revision
  )
    return fail("화면 정보가 변경되었습니다. 다시 확인하세요.");
  if (w.pendingBattle || w.encounters?.pending || w.people.heirChoices)
    return fail("전투·사건·후계자 선택을 먼저 마쳐야 합니다.");
  let result;
  if (intent.type === "enable-governance") {
    if (w.governance) return fail("내정 엔진이 이미 적용되었습니다.");
    initializeGovernance(w);
    result = { ok: true };
  } else if (intent.type === "enable-modules") {
    if (w.courtLife || w.autonomy || w.tacticalEngine)
      return fail("모듈이 이미 적용되었습니다.");
    initializeAutonomy(w, { mode: "active" });
    initializeCourtLife(w);
    w.tacticalEngine = { version: 20, enabled: true };
    result = { ok: true };
  } else if (intent.type === "private-court-command") {
    result = courtLifeCommand(w, {
      ...intent.payload,
      actorId: w.player,
      estateId: intent.estateId,
      id: intent.commandId,
      sequence: intent.privateSequence,
      expectedRevision: intent.privateRevision,
    });
  } else if (intent.type === "government-command") {
    result = governanceCommand(w, {
      ...intent.payload,
      id: `government:${intent.commandId}`,
      actorId: w.player,
      expectedRevision: intent.governmentRevision,
    });
  } else if (intent.type === "appoint-administrator")
    result = appointAdministrator(
      w,
      w.player,
      intent.estateId,
      intent.personId,
    );
  else if (intent.type === "transfer-funds")
    result = transferEstateFunds(w, w.player, intent.estateId, intent.amount);
  else if (["relief", "tax"].includes(intent.type))
    result = dispatchCampaignCommand(w, {
      type: intent.type,
      actorId: w.player,
      estateId: intent.estateId,
    });
  else return fail("연결되지 않은 명령입니다.");
  if (result.ok)
    w.courtCommands = {
      sequence: intent.sequence,
      lastCommandId: intent.commandId,
    };
  return result;
}
