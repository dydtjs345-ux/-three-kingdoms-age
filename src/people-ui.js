import {
  TRAITS,
  TRAIT_BY_ID,
  personModel,
  effectiveSkills,
  campaignCommanderProfile,
} from "./people-rules.js?v=0.7.0";
import { person } from "./people-state.js?v=0.7.0";
import { opinion, legalKin } from "./people-life.js?v=0.7.0";
export const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ],
  );
export function creatorPanel() {
  return `<details class="v07-creator"><summary>커스텀 캐릭터 생성기</summary><label><input id="useCustom" type="checkbox"> 선택한 신분의 인물을 직접 설정</label><p class="rule-note">NPC 성격은 최대 3개입니다. 커스텀 플레이어의 특성 개수에는 제한이 없습니다. 치트 OFF는 상충 특성과 포인트 100을 검사합니다.</p><div class="stats-grid"><label>이름<input id="customName" value="새 가문의 주인" maxlength="40"></label><label>나이<input id="customAge" type="number" min="18" max="80" value="25"></label><label>성별<select id="customSex"><option value="m">남성</option><option value="f">여성</option></select></label><label><input id="customCheat" type="checkbox"> 치트 ON</label></div><div class="stats-grid">${[
    ["martial", "무력"],
    ["command", "지휘"],
    ["charisma", "외교"],
    ["intrigue", "계략"],
    ["stewardship", "관리"],
    ["learning", "학식"],
  ]
    .map(
      ([key, name]) =>
        `<label>${name}<input data-custom-skill="${key}" type="number" min="0" max="100" value="40"></label>`,
    )
    .join(
      "",
    )}</div><input id="traitSearch" placeholder="특성 검색"><p id="creatorCost" class="rule-note">0 / 100 포인트</p><div class="trait-selector">${TRAITS.map((t) => `<label data-trait-row="${esc(t.name + " " + t.id)}"><input type="checkbox" data-custom-trait="${t.id}"><b>${esc(t.name)}</b> · ${t.cost}점 <small>${esc(t.description)}</small></label>`).join("")}</div></details>`;
}
export function readCreator(document) {
  if (!document.getElementById("useCustom")?.checked) return null;
  return {
    name: document.getElementById("customName").value,
    age: Number(document.getElementById("customAge").value),
    sex: document.getElementById("customSex").value,
    cheat: document.getElementById("customCheat").checked,
    portraitId: document.getElementById("customPortrait")?.value || undefined,
    traits: [...document.querySelectorAll("[data-custom-trait]:checked")].map(
      (e) => e.dataset.customTrait,
    ),
    skills: Object.fromEntries(
      [...document.querySelectorAll("[data-custom-skill]")].map((e) => [
        e.dataset.customSkill,
        Number(e.value),
      ]),
    ),
  };
}
export function livePeoplePanel(w, id = w.player) {
  const c = person(w, id);
  if (!c) return "";
  const stats = effectiveSkills(w, c),
    names = {
      diplomacy: "외교",
      intrigue: "계략",
      command: "지휘",
      stewardship: "관리",
      learning: "학식",
      prowess: "무력",
    };
  const family = (label, ids) =>
    `<p>${label}: ${
      ids
        .map((id) => {
          const p = person(w, id);
          return p
            ? `<button data-action="inspectPerson" data-person="${id}">${esc(p.name)}${p.alive ? "" : " †"} · ${p.age}세</button>`
            : "";
        })
        .join(" ") || "기록 없음"
    }</p>`;
  const kin = [
    ...new Set(
      w.characters
        .filter(
          (x) => x.id !== id && c.parents.some((p) => x.parents?.includes(p)),
        )
        .map((x) => x.id),
    ),
  ];
  const profile = campaignCommanderProfile(w, c);
  const candidates = w.characters
    .filter(
      (x) =>
        x.alive &&
        x.age >= 18 &&
        x.id !== id &&
        !x.spouses.length &&
        !legalKin(w, c, x),
    )
    .sort((a, b) => (a.faction !== c.faction) - (b.faction !== c.faction))
    .slice(0, 120);
  const options = (list) =>
    list
      .map(
        (x) => `<option value="${x.id}">${esc(x.name)} · ${x.age}세</option>`,
      )
      .join("");
  const own = id === w.player;
  return `<div class="section-title">실제 인물 · ${esc(c.name)} <small>${c.alive ? "생존" : "사망"} · ${c.age}세</small></div><p class="rule-note">개인 재산 ${Math.floor(c.treasury)}금 · 스트레스 ${Math.floor(c.stress)} · 특성 ${c.traits.length}개<br>${Object.entries(
    stats,
  )
    .map(([k, n]) => names[k] + " " + n)
    .join(
      " / ",
    )}<br>위 능력치는 경제·관계·AI·전투에 실제 적용됩니다.</p><div class="trait-chips">${c.traits.map((id) => `<span title="${esc(TRAIT_BY_ID[id]?.description || "기존 저장의 미매핑 특성")}">${esc(TRAIT_BY_ID[id]?.name || id)}</span>`).join("")}</div><details open><summary>가계도 · 법적 가족</summary>${family("부모", c.parents)}${family("배우자", c.spouses)}${family("자녀", c.children)}${family("형제자매", kin)}</details><p class="rule-note">미발각 혈통·타인의 비밀은 가족 화면에 표시하지 않습니다. 생존 인물 ${w.characters.filter((c) => c.alive).length}명 / 출생 ${w.people.stats.births} / 사망 ${w.people.stats.deaths}</p>
 ${
   own
     ? `<div class="section-title">가족·정치 명령</div><label>혼인 제안 상대<select id="marriageTarget">${options(candidates)}</select></label><button data-action="peopleMarry">혼인 제안 · 상대 동의 필요</button>${c.children.some((id) => person(w, id)?.alive) ? `<label>후계자<select id="heirTarget">${options(c.children.map((id) => person(w, id)).filter((x) => x?.alive && x.faction === c.faction))}</select></label><button data-action="peopleHeir">후계자 지정</button>` : ""}<label>교육할 자녀<select id="wardTarget">${options(c.children.map((id) => person(w, id)).filter((x) => x?.alive && x.age < 18))}</select></label><button data-action="peopleEducate">직접 교육 담당</button><button data-action="peopleFaction">정치 파벌 결성</button><label>가입할 파벌<select id="politicalFactionTarget">${w.people.factions
         .filter(
           (f) =>
             f.active && f.nationId === c.faction && !f.members.includes(c.id),
         )
         .slice(0, 40)
         .map(
           (f) =>
             `<option value="${f.id}">${esc(person(w, f.leaderId)?.name)} · ${f.members.length}명 · ${esc(f.goal)}</option>`,
         )
         .join(
           "",
         )}</select></label><button data-action="peopleJoinFaction">파벌 가입</button>${c.liege ? '<button data-action="peopleRebel">직속 주군에 반란 요구 · 영향력38 필요</button>' : ""}`
     : ""
 }
 <details><summary>전술 엔진 전달값</summary><p class="rule-note">${esc(profile.schema)} · 지휘 ${profile.leadership} / 주도 ${profile.initiative} / 규율 ${profile.discipline} / 공격성 ${profile.aggression}<br>선호: ${esc(profile.preferredPosture)} · 전공 ${profile.experience}<br>성향은 전술 선택의 가중치이며 승패를 미리 정하지 않습니다.</p></details>`;
}
