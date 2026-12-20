export const familyWave = [
  {
    "id": "w2f-cradle-gift",
    "title": "요람에 매긴 값",
    "scene": "{visitor}은 양자로 받아들인 아이의 요람 밑에서 친가의 성을 새긴 나무 조각을 발견한다. 그 조각을 함께 두면 두 집 모두 자기 편에 선 아이로 여길 수 있다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "두 가문의 표식을 나란히 남긴다",
        "result": "아이의 지난날을 지우지 않지만 집안 어른들은 제례 순서를 따로 정해 달라고 한다.",
        "command": "record",
        "delay": 4,
        "next": "w2f-repair-cradle-mark"
      },
      {
        "id": "b",
        "label": "표식은 집 안에 보관한다",
        "result": "가계의 기록은 명료해 보이지만 아이가 자기 이야기를 꺼낼 때 이유를 알려줘야 한다."
      }
    ]
  },
  {
    "id": "w2f-care-before-name",
    "title": "이름보다 먼저 지은 집",
    "scene": "{place}에서 몇 해 돌본 아이에게 자기 이름을 주려는 {visitor}은 그 집을 먼저 손봐 달라 한다. 사는 곳이 안정되기 전까지 새 성씨를 묻지 않겠다는 뜻이다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "거처부터 수리한다",
        "result": "아이의 일상은 유지되나 상속 의논은 한철 늦어진다.",
        "command": "pay"
      },
      {
        "id": "b",
        "label": "출생의 내력을 적고 수리는 따로 맡는다",
        "result": "장부의 혼동은 줄지만 지금 필요한 수리를 뒤로 미룬다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w2f-river-adoption-ledger",
    "title": "나루를 건넌 가족",
    "scene": "{visitor}은 수해 뒤 돌보게 된 아이의 친족을 {realm}에서 찾았다. 아이는 함께 살고 있지만 이미 친가에서는 기다리는 사람이 있었다.",
    "theme": "succession",
    "roles": [
      "foreign",
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "왕래할 길을 먼저 의논한다",
        "result": "어느 쪽도 아이를 서류 한 장으로 보내지 않으며 왕래 비용을 나눈다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "아이의 뜻을 들을 때까지 현 거처를 유지한다",
        "result": "지금의 삶은 안정되지만 기다리던 집은 몫을 빼앗겼다고 느낄 수 있다."
      }
    ]
  },
  {
    "id": "w2f-foster-last-ritual",
    "title": "재배를 배운 어른",
    "scene": "{visitor}은 자신을 기른 양가 어른을 위해 마지막 절차를 맡고 싶다. 친가에서도 보름 뒤 같은 역할을 요구한다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "두 일정을 묶지 않고 따로 기록한다",
        "result": "돌봄과 혈연을 모두 인정하나 집안의 서열 논의가 길어진다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "한쪽 의식만 맡고 나머지에 찾아간다",
        "result": "일은 간소해지나 맡지 않은 쪽은 정을 재는 셈으로 읽을 수 있다."
      }
    ]
  },
  {
    "id": "w2f-stepfather-horse-name",
    "title": "훈련장에 붙인 두 이름",
    "scene": "{visitor}이 새가정 아이에게 예전 아버지의 말 이름을 쓰게 했다. 훈련장에서는 아이가 새집 이름을 거부한다고 여긴다.",
    "theme": "education",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "말에 이름을 정한 사람은 아이임을 알린다",
        "result": "아이의 기억을 존중하나 훈련장 사람들이 가족사를 알게 된다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "공식 장부에만 별명을 하나 더 적는다",
        "result": "아이에게 선택지는 늘지만 집안사람에게 바른 이름을 따로 알려야 한다."
      }
    ]
  },
  {
    "id": "w2f-stepmother-store-door",
    "title": "양쪽에서 열리는 곳간",
    "scene": "{visitor}은 새가정 아이들의 몫을 낡은 곳간 문 두 짝에 따로 표시하자 한다. 집을 합친다는 기쁨보다 곡식이 섞일까 하는 염려가 앞선다.",
    "theme": "estate",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "공동 식량과 각 아이의 몫을 나눈다",
        "result": "식탁은 하나로 두지만 관리할 장부가 늘어난다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "올해만 한 우리로 쓰고 겨울에 다시 정한다",
        "result": "살림은 단순하지만 식량이 모자라면 누가 먼저 양보할지 정해지지 않는다."
      }
    ]
  },
  {
    "id": "w2f-daughter-returning-from-debt",
    "title": "빚을 갚고 온 딸",
    "scene": "오랫동안 바깥집 일을 맡던 {visitor}이 선대의 빚을 갚고 돌아왔다. 상속 명부엔 집을 떠나던 때의 표시가 그대로 남아 있다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "빚과 상속 자격을 별도로 적는다",
        "result": "공로에 맞는 대접은 생기나 상속인이 바뀐 것은 아니다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "상속 협의를 다시 연다",
        "result": "돌아온 이도 발언권을 얻지만 분배를 믿고 밭을 갈던 이가 불안해한다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w2f-distant-heir-comes",
    "title": "낯선 발음, 익숙한 벽",
    "scene": "오래 외국에서 큰 {visitor}이 집의 기둥마다 어린 시절의 별명을 정확히 말한다. 말투만 듣고 멀리 보내진 후계자임을 믿지 못하던 사람들이 어렵게 귀를 기울인다.",
    "theme": "succession",
    "roles": [
      "foreign",
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "기억은 증거 하나로만 남긴다",
        "result": "섣불리 판단하지 않으나 오래 헤어진 사람은 또 기다린다.",
        "command": "investigate"
      },
      {
        "id": "b",
        "label": "일단 집안의 손님으로 맞는다",
        "result": "살 곳은 생기되 상속을 인정했는지는 별도로 공표해야 한다."
      }
    ]
  },
  {
    "id": "w2f-one-line-through-seal",
    "title": "단 한 줄의 기한",
    "scene": "선대가 {visitor}에게 남긴 분배 문서는 완전하지만 마지막 줄의 ‘첫눈 전’에만 옆에서 취소선을 그었다. 기한을 늘린 것인지 약속 모두를 거둔 것인지 불분명하다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "그 줄 전의 효력부터 확정한다",
        "result": "남은 분배는 진행하나 기한에 걸린 땅만 묶인다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "같은 때 작성한 다른 문서를 조사한다",
        "result": "공통 관행을 찾을 기회는 있지만 누구도 먼저 몫을 받지 못한다.",
        "command": "investigate"
      }
    ]
  },
  {
    "id": "w2f-living-successor-rests",
    "title": "아직 비워지지 않은 자리",
    "scene": "권한을 넘겼던 {visitor}이 몸이 회복되자 혼자 마을의 청원을 읽을 수 있다고 말한다. 새 책임자는 청원에 자기 이름을 올린 지 얼마 되지 않았다.",
    "theme": "succession",
    "roles": [
      "liege",
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "판정과 일상을 서로 나눠 맡긴다",
        "result": "예전 지혜와 새 책임을 함께 쓰나 청원하는 이가 어느 문을 두드릴지 헷갈린다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "넘긴 권한의 기한을 그대로 지킨다",
        "result": "정해진 순서는 명확하나 선대는 건강이 나아도 밖에 서게 된다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w2f-spouse-same-posture",
    "title": "두 가지 맞절",
    "scene": "알현 자리에서 {visitor}은 가문의 대표로 먼저 절을 해야 한다. 사석에서 배우자를 대하는 예를 왕실 앞에도 그대로 기대하는 사람이 있다.",
    "theme": "marriage",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "공식 차례대로 절하고 돌아와 설명한다",
        "result": "공적 서열은 지키나 배우자에게는 다른 사람 앞에서 늦게 인정받은 순간이 남는다.",
        "command": "reconcile"
      },
      {
        "id": "b",
        "label": "둘이 함께 예를 올리겠다고 미리 밝힌다",
        "result": "사이는 드러나지만 각자가 어떤 자격으로 왔는지 문서에 다시 적어야 한다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w2f-spouse-guards-other-gate",
    "title": "다른 성문을 지키는 편",
    "scene": "{visitor}의 임무를 새로 받은 성문은 우리 집과 토지 분쟁 중인 고을 쪽이다. 배우자는 맡은 직책에 부끄럽지 않으려면 그 고을의 말을 먼저 들어야 한다고 설명한다.",
    "theme": "marriage",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "일을 바꾸라고 하지 않는다",
        "result": "배우자의 권한은 존중하지만 우리 집은 자기 말이 먼저 닿지 않을 수 있다."
      },
      {
        "id": "b",
        "label": "각 가문이 입장을 적고 다른 사람이 판정한다",
        "result": "청원은 공평해 보이나 부부는 해결에 직접 손을 보탤 수 없다.",
        "command": "mediation",
        "delay": 2,
        "next": "w2f-map-after-duty"
      }
    ]
  },
  {
    "id": "w2f-spouse-guest-seat",
    "title": "이 손님은 어느 집 사람이오",
    "scene": "{visitor}이 자기 쪽 옛 동료를 모셔 왔다. 그 손님은 지금 다른 집의 관직을 맡아, {place}의 자리에 앉는 것만으로도 편을 들었다는 말이 날 수 있다.",
    "theme": "marriage",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "누구의 손님인지 기록하지 않고 사적으로 맞는다",
        "result": "개인적 우의는 보전되지만 빈 기록을 보고 행색을 이리저리 추측한다.",
        "command": "conceal"
      },
      {
        "id": "b",
        "label": "관직과 사석의 자리를 분리한다",
        "result": "의도를 분명히 하나 무언가를 숨기려 애쓴다는 소리는 남는다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w2f-spouse-veto-masons",
    "title": "재목을 기다리는 집",
    "scene": "{visitor}은 관직으로 받은 목재를 우리 집 수리에 쓰지 않겠다고 한다. 그런데 수리를 미룬 작업자의 품삯은 사적으로도 책임져야 한다.",
    "theme": "marriage",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "품삯은 사비로 주고 재목을 기다린다",
        "result": "규정은 지키지만 수리는 더 늦고 금고는 먼저 비게 된다.",
        "command": "pay"
      },
      {
        "id": "b",
        "label": "집의 일부터 규모를 줄인다",
        "result": "빚은 줄지만 일터를 기다리던 여러 집은 돌아서야 한다."
      }
    ]
  },
  {
    "id": "w2f-spouse-judges-uncle",
    "title": "친척을 부른 자리",
    "scene": "{visitor}의 공적 판정에 나를 기른 어른의 땅이 걸려 있다. 배우자는 그대로 판정하더라도 우리 둘은 안채에서 이 일로 언성을 높이지 말자고 한다.",
    "theme": "marriage",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "친족의 뜻을 듣고 판정에는 관여하지 않는다",
        "result": "어른의 체면은 챙기되 판정이 불리하면 둘 다 원망을 받을 수 있다."
      },
      {
        "id": "b",
        "label": "이 사건만 다른 판정자에게 맡긴다",
        "result": "이해관계는 명료하나 배우자의 판단을 믿지 않은 것처럼 보인다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w2f-dinner-pledge-namesake",
    "title": "동명이인의 한 잔",
    "scene": "{visitor}의 잔치에서 같은 이름을 가진 두 사람이 동시에 일어섰다. 혼인 의사를 말하라는 소리는 들렸으나 누구에게 한 말인지 주최한 집만 알고 있다.",
    "theme": "marriage",
    "roles": [
      "peer"
    ],
    "choices": [
      {
        "id": "a",
        "label": "당사자 둘의 뜻을 따로 확인한다",
        "result": "체면을 크게 잃지는 않지만 정해진 순서를 멈추게 된다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "모호한 제안을 잔치에서 거둔다",
        "result": "어느 쪽도 묶이지 않지만 두 사람이 따로 눈총을 받는다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w2f-pledge-things-not-people",
    "title": "예물과 이삿짐의 구분",
    "scene": "{visitor}은 혼례 뒤에도 장인 집에 남겨둘 물레를 예물 목록에서 빼자고 한다. 예식에 올렸다면 새집 소유라는 마을의 통념과 어긋난다.",
    "theme": "marriage",
    "roles": [
      "vassal"
    ],
    "choices": [
      {
        "id": "a",
        "label": "사용하는 집과 소유자를 따로 적는다",
        "result": "물레는 멈추지 않지만 고장 났을 때 값을 누가 낼지 정해야 한다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "새집 물레를 별도로 마련한다",
        "result": "규칙은 간단하나 정작 돌 볼 사람도 물레 값도 두 몫이 된다.",
        "command": "pay"
      }
    ]
  },
  {
    "id": "w2f-two-views-one-arch",
    "title": "아치 아래의 두 시야",
    "scene": "두 증인은 같은 문 아래를 지나는 {visitor}을 봤다. 한 사람은 햇빛을 등지고, 다른 사람은 등잔을 앞에 들고 있었다.",
    "theme": "rumor",
    "roles": [
      "any"
    ],
    "choices": [
      {
        "id": "a",
        "label": "각자 서 있던 자리부터 물어본다",
        "result": "두 사람이 거짓말했다는 단정은 피하나 증언만으로 누구였는지 밝힐 순 없다.",
        "command": "investigate",
        "delay": 2,
        "next": "w2f-new-door-hour"
      },
      {
        "id": "b",
        "label": "확실히 겹친 부분만 기록한다",
        "result": "판정은 적어도 부풀지 않지만 억울함을 풀 충분한 답도 없다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w2f-unread-to-sighted",
    "title": "낭독과 기억이 다른 날",
    "scene": "{visitor}은 한 문서를 여러 명에게 읽어줬다고 한다. 그중 두 사람은 서로 다른 말이었다고 기억한다. 한 사람은 말보다 낭독을 멈춘 곳을 확실히 안다.",
    "theme": "rumor",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "문장과 멈춘 곳을 다시 확인한다",
        "result": "읽어 준 사람이 기억을 고칠 기회를 얻지만 듣던 이들의 믿음은 흔들린다.",
        "command": "investigate"
      },
      {
        "id": "b",
        "label": "듣지 못한 사람 앞에서 새로 읽는다",
        "result": "이제 뜻은 명확하지만 처음의 약속이 무엇이었는지는 확정하지 못한다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w2f-offer-returned-by-hand",
    "title": "비공개로 돌려준 꽃",
    "scene": "{visitor}은 내가 선물한 물건만 조용히 내보내고 꽃은 남겼다. 말로는 친분뿐이라 하면서 그 꽃이 시드는 일은 보고 싶지 않다고 한다.",
    "theme": "affair",
    "roles": [
      "peer",
      "foreign"
    ],
    "requires": {
      "minAge": 18,
      "otherMinAge": 18
    },
    "choices": [
      {
        "id": "a",
        "label": "상대가 정한 선을 그대로 받아들인다",
        "result": "더 가까워지지는 않지만 상대의 말과 행동을 억지로 하나로 단정하지 않는다."
      },
      {
        "id": "b",
        "label": "관계의 뜻을 다시 직접 묻는다",
        "result": "말은 분명해질 수 있으나 상대가 이미 편히 물러서길 바랐다면 부담이 된다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w2f-mute-courier",
    "title": "인사만 할 수 있는 날",
    "scene": "{visitor}은 서로를 만나고 싶은 마음이 있더라도 공식 행렬을 지나는 이들 앞에선 먼저 인사만 하고 가자고 한다. 사적인 말이 약정으로 쓰일까 두렵다고 한다.",
    "theme": "affair",
    "roles": [
      "peer"
    ],
    "requires": {
      "minAge": 18,
      "otherMinAge": 18,
      "needsMarriage": true,
      "minOpinion": 18
    },
    "choices": [
      {
        "id": "a",
        "label": "공적인 인사로 남겨 둔다",
        "result": "비밀은 만들어지지 않고, 더 이야기할 기회가 누군가에게 넘어갈 수 있다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "따로 마음을 전하고 상대의 답을 기다린다",
        "result": "상대가 받아들이면 가까워지지만 거절이나 소문을 감당해야 한다.",
        "command": "beginAffair"
      }
    ]
  },
  {
    "id": "w2f-debts-for-love",
    "title": "빚을 갚지 않는 호의",
    "scene": "{visitor}은 큰 부탁을 한 뒤 내 마음도 받아줄 수 없느냐는 질문을 받곤 했다고 이야기한다. 이번에는 호의가 선택을 대신하지 않기를 바란다.",
    "theme": "affair",
    "roles": [
      "peer",
      "foreign"
    ],
    "requires": {
      "minAge": 18,
      "otherMinAge": 18
    },
    "choices": [
      {
        "id": "a",
        "label": "빌린 몫부터 확실히 갚는다",
        "result": "호의와 감정을 갈라내지만 지출이 크고 마음을 들을 기회는 늦어진다.",
        "command": "pay"
      },
      {
        "id": "b",
        "label": "아무 대가도 달지 않았음을 밝힌다",
        "result": "상대가 자유롭게 답하도록 하지만 뒤에 서 있던 가문들은 셈을 모르는 말이라 한다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w2f-plain-new-name",
    "title": "연서에서 뺀 호칭",
    "scene": "{visitor}의 글은 다른 편지와 달리 우리 가문의 칭호를 쓰지 않는다. 내 이름부터 부르고 싶지만 받는 내 뜻도 같을 때에만 답해 달라 한다.",
    "theme": "affair",
    "roles": [
      "peer",
      "foreign"
    ],
    "requires": {
      "minAge": 18,
      "otherMinAge": 18,
      "needsMarriage": true,
      "minOpinion": 18
    },
    "choices": [
      {
        "id": "a",
        "label": "내 이름으로 같은 마음을 답한다",
        "result": "두 사람이 서로를 고를 수 있지만 집에 걸린 약속과 달라질 수 있다.",
        "command": "beginAffair",
        "delay": 3,
        "next": "w2f-name-letter-returned"
      },
      {
        "id": "b",
        "label": "사무 문서로만 받아들인다",
        "result": "가문에는 분란이 없고 상대는 자신에게 잘못한 일이 없는지 한동안 궁금해한다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w2f-dream-festival-rehearsal",
    "title": "다시 보는 첫 장면",
    "scene": "{visitor}은 사람들이 새 혼인처럼 이야기하는 그날을 두 사람이 한동안 제대로 말 섞지 않았던 저녁으로 기억한다. 새 소문이 아니라 먼저 그날의 이야기부터 풀고 싶어 한다.",
    "theme": "affair",
    "roles": [
      "spouse"
    ],
    "requires": {
      "minAge": 18,
      "otherMinAge": 18
    },
    "choices": [
      {
        "id": "a",
        "label": "혼례 얘기와 오늘을 한 자리에서 말한다",
        "result": "두 사람은 같은 과거를 강요하지 않되 서로 해석이 달랐음을 받아들인다.",
        "command": "reconcile"
      },
      {
        "id": "b",
        "label": "지금부터 지킬 약속만 정리한다",
        "result": "서로 탓할 일은 줄지만 해결되지 않은 이야기는 각자의 기억에 남는다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w2f-stepbrother-bee-season",
    "title": "벌통과 새 울타리",
    "scene": "새가정의 두 형제가 울타리를 새로 세우려 한다. {visitor}은 벌이 날던 길은 어느 밭 몫도 아니라고 말하고, 벌통 주인은 독이 묻은 꽃을 걱정한다.",
    "theme": "estate",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "벌통을 옮길 철까지 울타리를 낮춘다",
        "result": "한철의 벌농사는 지키나 밭 경계가 불명확한 채 오래 간다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "울타리를 제때 세우고 벌농사의 비용을 나눈다",
        "result": "나의 권리는 명확해지지만 앞으로 자연의 손해까지 장부에서 셈하게 된다.",
        "command": "pay"
      }
    ]
  },
  {
    "id": "w2f-two-north-ways",
    "title": "뒤뜰에서 겨울을 세다",
    "scene": "{visitor}은 몸을 돌보느라 예전에 맡던 밭을 오래 비웠다. 그동안 새 배우자의 아이가 밭을 갈던 사람들에게 다른 길을 열어주었다.",
    "theme": "estate",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "예전 경작권과 새 통행권을 함께 보존한다",
        "result": "두 가정의 수고를 지우지 않되 같은 길의 보수 비용을 다시 협의한다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "밭을 돌려준 뒤 마을길 값을 지급한다",
        "result": "일은 빨라지나 값을 받는 사람들이 길을 돈으로 팔았다는 시비를 받는다.",
        "command": "pay"
      }
    ]
  },
  {
    "id": "w2f-last-indispensable-jars",
    "title": "부부 중 먼저 가진 항아리",
    "scene": "{visitor}은 혼례 전에 따로 빚은 항아리와 함께 산 뒤 마련한 항아리를 구별하기 어렵다고 한다. 아직 요긴한 것은 적은 물로도 제 일을 하는 오래된 것들이다.",
    "theme": "estate",
    "roles": [
      "vassal"
    ],
    "choices": [
      {
        "id": "a",
        "label": "어느 쪽이 먼저 만들었는지보다 지금 쓰는 집을 적는다",
        "result": "물길은 그대로 유지되지만 물건의 옛 내역을 지운 것처럼 보인다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "물 새는 것까지 모두 세고 바꿔 맡긴다",
        "result": "구분은 명료해도 짐을 날리느라 장터 일이 밀린다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w2f-whom-the-tiles-paid",
    "title": "한 지붕 아래 두 계산",
    "scene": "{visitor}이 오랜 별거 동안 우리 집 지붕을 손봤다. 기왓값은 한쪽이 댔지만 겨울마다 위험한 일을 한 사람은 다른 쪽 식구였다는 사실을 나중에 알게 됐다.",
    "theme": "estate",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "물자와 품을 따로 값매긴다",
        "result": "노동이 장부에 오르지만 양쪽 모두 처음 생각한 몫을 받진 못한다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "다음 수리를 번갈아 맡기로 한다",
        "result": "당장 정산은 피하나 둘이 오래 협력해야 하는 약속이 생긴다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w2f-mourning-who-knows-songs",
    "title": "장례에 이름을 못 쓰는 사람",
    "scene": "{visitor}은 물려받을 것이 없음을 안다면서도 선대가 좋아한 첫 곡을 장례에서 부르게 해달라고 청한다. 혼외에서 난 친족의 이름을 장례 명단에 올릴지는 아직 합의하지 못했다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "곡은 맡기되 상속 논의는 따로 둔다",
        "result": "정은 인정받고 땅을 둘러싼 양쪽의 기약은 그대로 남는다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "이름은 내리되 곡을 모두 함께 부른다",
        "result": "장례를 치르지만 누가 노래를 가르쳐 왔는지는 인정받지 못한다."
      }
    ]
  },
  {
    "id": "w2f-spare-harp-tuning",
    "title": "비워둔 줄 하나",
    "scene": "{visitor}은 선대가 남긴 악기의 끊어진 줄이 자신의 몫이라는 약속을 기억한다. 악기를 나누면 연주할 수 없기에 다른 상속인들은 부품 이야기는 그만하자고 한다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "악기를 함께 빌려주는 방식으로 합의한다",
        "result": "음악은 남지만 주인이 한 사람으로 정해지진 않는다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "끊어진 줄 대신 다른 물건을 고르게 한다",
        "result": "상속이 쉬워지나 선대가 줄에 담았던 뜻은 가문에 구전으로만 남는다."
      }
    ]
  },
  {
    "id": "w2f-cannot-read-a-promise",
    "title": "내 몫을 읽을 두 눈",
    "scene": "{visitor}은 상속 문서를 읽지 못하는 사람에게 물려줄 몫부터 자기 손으로 짚어주고 싶다고 한다. 증인은 글보다 먼저 약속을 들었던 사람이다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "문서와 낭독의 증인을 따로 세운다",
        "result": "받는 이도 내용을 알지만 가족 밖의 손을 더 빌려야 한다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "문서는 봉해 두고 집안을 한자리에서 부른다",
        "result": "공개 중재는 줄지만 뒤에 남을 계기가 말의 기억뿐이다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w2f-not-blood-not-son",
    "title": "부를 말이 없던 아이",
    "scene": "{visitor}이 우리 집에서 큰 아이의 결혼 서찰에 자신을 부모 대신 후원자로 적어달라 한다. 뒤늦게 받아들인 친가도 그 사람이 아이를 키운 것은 서로 안다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "두 역할을 구분하여 나란히 적는다",
        "result": "사랑과 혈연을 둘 다 적으나 성대한 자리에 누가 앞에 설지가 남는다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "당사자가 직접 원하는 칭호를 적는다",
        "result": "당사자 뜻은 살아나지만 다른 집의 관습을 바꾸지는 못한다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w2f-forked-market-dates",
    "title": "엇갈린 두 장날",
    "scene": "{visitor}을 봤다는 증인 둘의 말은 걸어가던 사람의 옷과 발걸음까지 닮았다. 그러나 한쪽은 사흘 전 장날을, 다른 쪽은 다음 고을의 장날을 기억한다.",
    "theme": "rumor",
    "roles": [
      "any"
    ],
    "choices": [
      {
        "id": "a",
        "label": "사람보다 장날부터 맞춰본다",
        "result": "틀릴 수 있는 기억을 가려내되 똑같은 옷이 왜 두 번 나왔는지는 알지 못한다.",
        "command": "investigate"
      },
      {
        "id": "b",
        "label": "일치하는 옷차림도 확신의 근거로 보지 않는다",
        "result": "오판은 피하기 쉬우나 누군가 지체를 일부러 한다고 나선다."
      }
    ]
  },
  {
    "id": "w2f-stutter-in-chamber",
    "title": "한 번 막힌 이름",
    "scene": "{visitor}은 증언 자리에서 어떤 친족의 이름을 말하려다 막혔다. 모두가 그 침묵을 감춘 마음으로 여겼지만 그 사람은 서두르기만 하면 말을 더듬는다.",
    "theme": "rumor",
    "roles": [
      "court"
    ],
    "choices": [
      {
        "id": "a",
        "label": "말을 다듬을 시간을 주고 다시 듣는다",
        "result": "증언은 더 나아질 수 있지만 남들은 말을 맞추도록 둔 시간이라 흠잡는다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "사실만 따로 글로 받아 비교한다",
        "result": "말을 잘해야 이기는 자리는 피하나 글로 옮긴 문장은 한 번 더 해석을 거친다.",
        "command": "investigate"
      }
    ]
  },
  {
    "id": "w2f-lamp-missing-on-record",
    "title": "등값이 빠진 증언",
    "scene": "{visitor}은 사람 얼굴을 알아보고도 조사에선 자신이 무엇을 밝히고 있었는지 묻지 않았다고 말한다. 등잔값이 장부에 없다 해서 그곳에 빛이 없었다고 할 수도 없다.",
    "theme": "rumor",
    "roles": [
      "vassal"
    ],
    "choices": [
      {
        "id": "a",
        "label": "등을 든 다른 사람을 찾는다",
        "result": "그날을 좀 더 구체적으로 살피지만 지금의 증인은 판단을 보류당한다.",
        "command": "investigate"
      },
      {
        "id": "b",
        "label": "누가 아니라 무엇이 보였는지만 기록한다",
        "result": "증언의 범위는 명료하나 당장 사람을 확정하려던 집안은 물러서야 한다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w2f-witness-kin-greeting",
    "title": "증언하기 전의 인사",
    "scene": "{visitor}이 우리 집 친족에게 우연히 인사를 한 모습을 본 사람이, {realm}의 사신이 증언하기 전 말을 맞췄다고 주장한다. 무슨 말을 했는지는 들리지 않았다.",
    "theme": "rumor",
    "roles": [
      "foreign"
    ],
    "choices": [
      {
        "id": "a",
        "label": "인사 여부와 증언의 근거를 분리한다",
        "result": "아는 사람이라는 사실만으로 몰아세우지 않지만 증언을 검증할 일이 더 남는다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "양국에 같은 질문을 문서로 보낸다",
        "result": "유리한 말만 골랐다는 의심은 줄지만 상대국도 증인의 입장을 정해야 한다.",
        "command": "investigate"
      }
    ]
  },
  {
    "id": "w2f-public-games-with-no-stakes",
    "title": "첫 내기에는 판돈 없이",
    "scene": "{visitor}이 아이의 셈이 빠르다며 장터에서 함께 내기에 나가자 한다. 집안에서는 이기든 지든 남의 돈을 어린 손에 쥐게 할 생각이 없다고 한다.",
    "theme": "education",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "점수만 남기는 자리를 만든다",
        "result": "배운 것은 시험하되 주변 어른들이 자기 판돈을 걸고 싶어할 수 있다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "진짜 장부로 품삯 셈을 먼저 가르친다",
        "result": "재주는 쓸 곳을 얻지만 경쟁하며 익히던 재미는 줄어든다."
      }
    ]
  },
  {
    "id": "w2f-guard-not-chaperone",
    "title": "서로 다른 보호자의 뜻",
    "scene": "{visitor}이 아이를 바깥 문서고까지 데려다 줬다. 집에서는 보호를 고마워하지만 상대는 가르친 공도 함께 인정받을 줄 알았다.",
    "theme": "education",
    "roles": [
      "foreign",
      "court"
    ],
    "choices": [
      {
        "id": "a",
        "label": "그날의 공로와 다음의 역할을 나눠 적는다",
        "result": "이미 한 일은 존중하고, 이후 보호와 수업의 기대를 분리한다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "장래의 보호 계약을 새로 제안한다",
        "result": "아이는 익숙한 벗을 얻을 수 있지만 상대가 원한 공적 칭호는 얻지 못한다.",
        "command": "appointGuardian"
      }
    ]
  },
  {
    "id": "w2f-stepfamily-supper",
    "title": "둘이 지은 밥, 셋의 저녁",
    "scene": "{visitor}은 먼저 살던 가정의 아이가 우리 집 식탁의 자리를 아직 고르지 못했다고 한다. 아이가 원하는 건 첫날 자신의 옛 식기로 밥을 먹는 것이다.",
    "theme": "marriage",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "식기는 그대로 두고 앉을 자리는 함께 정한다",
        "result": "아이의 낯설음은 줄지만 집안에선 예전 가정의 표식을 꺼냈다고 말한다.",
        "command": "reconcile"
      },
      {
        "id": "b",
        "label": "한동안 아이가 먹을 곳을 스스로 고르게 한다",
        "result": "억지로 섞지 않으나 둘이 새 가정을 꾸렸다는 모양은 더디게 생긴다."
      }
    ]
  },
  {
    "id": "w2f-thirteenth-guest-lifetime",
    "title": "열세 번째 숟가락",
    "scene": "{visitor}은 살아 계신 선대가 차지하던 자리를 식구 수에 맞춰 줄이자고 한다. 재산을 이미 넘겼다 해도 그 사람은 매일 저녁 여전히 잊지 않고 찾아온다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "재산과 식탁의 권리를 따로 둔다",
        "result": "한 숟가락의 값은 이어지지만 다른 사양받은 친족도 같은 대접을 기대한다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "지낸 날만 장부에 적고 식구와 똑같이 나눈다",
        "result": "규칙은 누가 봐도 같으나 그 자리가 갖던 오랜 뜻은 옅어진다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w2f-repair-cradle-mark",
    "title": "나무가 닳은 자리",
    "scene": "계절이 바뀌어 요람을 손보는데 친가 표식은 그대로고 새 집 표식만 닳았다. {visitor}은 한쪽을 다시 새기기 전에 당사자에게 물을 때가 왔다고 말한다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "두 표식의 내력을 그대로 적는다",
        "result": "어느 집이 이겼다는 결론 대신 두 기록이 남는다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "함께 다음 물건의 표식을 정한다",
        "result": "옛 이름에 덧붙일 수는 있지만 새 이름을 고르지 않을 권리도 두 집이 받아들여야 한다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w2f-map-after-duty",
    "title": "돌아온 뒤에 보는 지도",
    "scene": "토지 판정을 다른 손에 맡긴 뒤 {visitor}은 지도에서 상대 고을이 고친 물길을 발견했다. 배우자는 맡은 직책이 끝났더라도 틀린 지도를 말없이 두고 싶지 않다.",
    "theme": "marriage",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "두 고을이 입회해 물길을 고친다",
        "result": "이제 지도는 정확하지만 지나간 판정을 손보자는 요구가 함께 열린다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "다음 측량일을 공식 기록에 남긴다",
        "result": "직책 밖의 행동은 하지 않으며 다음 사람에게 해묵은 숙제를 건넨다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w2f-new-door-hour",
    "title": "문이 닫힌 때가 같은가",
    "scene": "증언을 되짚은 {visitor}은 증인 둘이 문 닫힌 시각을 같은 날이라고 믿지만, 한 사람은 새벽 열던 일을 마지막 날로 셌다고 알려준다.",
    "theme": "rumor",
    "roles": [
      "any"
    ],
    "choices": [
      {
        "id": "a",
        "label": "시각이 불확실하다고 공개한다",
        "result": "맞지 않는 증언을 확정하지 않으나 답을 기다려 온 가족이 빈손으로 남는다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "사람과 문 기록을 따로 모은다",
        "result": "기억과 관리 일을 분리하되 그 문을 관리한 집도 새로 조사받는다.",
        "command": "investigate"
      }
    ]
  },
  {
    "id": "w2f-name-letter-returned",
    "title": "이름만 쓰인 답장",
    "scene": "사적인 글을 주고받은 뒤 {visitor}은 앞으로 친분을 계속 숨기는 게 공적 약속까지 나중에 해칠 수 있다고 말한다. 둘이 지금 결정해야 할 것은 어떤 편지를 더 쓰지 않을지다.",
    "theme": "affair",
    "roles": [
      "peer",
      "foreign"
    ],
    "choices": [
      {
        "id": "a",
        "label": "여기서 관계를 끝낸다",
        "result": "더 숨길 일을 만들지 않지만 이미 있던 간격의 이유는 설명해야 한다.",
        "command": "endAffair"
      },
      {
        "id": "b",
        "label": "공적인 일과 별개의 약속으로 보관한다",
        "result": "감정은 존중하지만 나중에 확인받기 어려운 약속이 늘어난다.",
        "command": "conceal"
      }
    ]
  }
];
