export const familyEvents = [
  {
    "id": "fam-lantern-two-houses",
    "title": "등불은 두 집에서",
    "scene": "{visitor}은 첫 혼인 때 선물받은 등잔을 지금의 우리 집 문 앞에 걸자고 한다. 예전 인척에게는 짐이 아니라 가문이 깃든 물건이다.",
    "theme": "marriage",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "옛 인척에게 먼저 묻는다",
        "result": "두 집이 물건의 뜻부터 합의하지만 첫 혼인의 이야기가 다시 공개된다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "우리 안채에서만 밝힌다",
        "result": "뜻은 둘만 간직하나 예전 인척을 의식한다는 말이 돈다."
      }
    ]
  },
  {
    "id": "fam-last-boundary",
    "title": "혼인 전에 그은 경계",
    "scene": "혼인을 앞둔 {visitor}은 {place}의 논 한 자락을 자신의 몫으로 분명히 적고 싶다. 상대 집은 결혼 전에 땅을 따지는 게 못마땅하다.",
    "theme": "marriage",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "쓰기 전 혼인 조건을 다시 확인한다",
        "result": "새 가정의 밑천은 생기나 양가가 쌀 한 섬까지 셈하기 시작한다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "논을 공동 경작지로 남긴다",
        "result": "잔치는 예정대로 열리지만 훗날 헤어지면 분리하기 어렵다."
      }
    ]
  },
  {
    "id": "fam-embroidered-receipt",
    "title": "비단 안쪽의 대금",
    "scene": "{visitor}이 소매 안감에 꿰맨 차용표를 내민다. 두 집안의 혼인 때 내걸었던 비단이 아직 갚지 않은 돈으로 산 물건이란 뜻이다.",
    "theme": "marriage",
    "roles": [
      "peer"
    ],
    "choices": [
      {
        "id": "a",
        "label": "혼인과 빚을 별도로 적는다",
        "result": "새 부부는 보호하지만 양가의 체면이 서지 않는다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "차용표의 공개를 미룬다",
        "result": "잔치는 지키지만 빚의 이자가 멈추지는 않는다.",
        "command": "conceal"
      }
    ]
  },
  {
    "id": "fam-leave-together",
    "title": "함께 나설 문",
    "scene": "{visitor}의 친정에서 오래 살아온 집을 비워 달라 한다. 배우자는 나와 함께 물러갈 수 없다면 혼자라도 그쪽에서 지내겠다고 말한다.",
    "theme": "marriage",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "한 철만 함께 머문다",
        "result": "두 사람이 함께하나 본래의 {place} 살림은 대리인에게 맡겨야 한다.",
        "command": "reconcile"
      },
      {
        "id": "b",
        "label": "두 집의 일을 각자 맡는다",
        "result": "눈앞의 의무를 살리는 대신 두 사람이 떨어져 지낸다는 말이 퍼진다."
      }
    ]
  },
  {
    "id": "fam-unsealed-cargo",
    "title": "봉인이 풀린 예물",
    "scene": "{visitor}이 가져온 혼인 예물 중 한 상자가 국경에서 열렸다. 상대 가문이 뜯었는지 지키던 사람이 열었는지는 확실하지 않다.",
    "theme": "marriage",
    "roles": [
      "foreign"
    ],
    "choices": [
      {
        "id": "a",
        "label": "두 집 증인 앞에서 다시 봉한다",
        "result": "예물은 받아도 앞날의 약속마다 증인을 요구하게 된다.",
        "command": "investigate"
      },
      {
        "id": "b",
        "label": "예물 없이 약조부터 맺자 한다",
        "result": "의심이 거짓이면 관계는 깊어지지만 상대는 모욕으로 여길 수 있다."
      }
    ]
  },
  {
    "id": "fam-clay-counterseal",
    "title": "서로 다른 진흙",
    "scene": "{visitor}에게 도착한 편지의 점토 봉인은 {place}의 흙이 아니다. 멀리 사는 연인의 것이라지만 교역상이 그 흙을 들여온 기록도 있다.",
    "theme": "affair",
    "roles": [
      "spouse"
    ],
    "requires": {
      "minAge": 18
    },
    "choices": [
      {
        "id": "a",
        "label": "발신부터 확인한다",
        "result": "단서가 생길 수 있으나 편지의 자유를 의심하는 사람도 생긴다.",
        "command": "investigate",
        "delay": 2,
        "next": "fam-sealed-memory"
      },
      {
        "id": "b",
        "label": "직접 물어본다",
        "result": "솔직함은 시험받지만 사실을 입증할 기록은 남기지 못한다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "fam-borrowed-voice",
    "title": "빌린 목소리",
    "scene": "{visitor}이 내 이름으로 곤란한 만남을 청한 노래를 듣고 찾아왔다. 노래의 문구는 내 것이지만 다른 이를 위해 베낀 거라 말할 수도 있다.",
    "theme": "affair",
    "roles": [
      "peer",
      "foreign"
    ],
    "requires": {
      "minAge": 18
    },
    "choices": [
      {
        "id": "a",
        "label": "곡은 내 것이고 초대는 아니라고 밝힌다",
        "result": "내 뜻은 분명해지나 노래를 전한 이의 이름이 거론된다."
      },
      {
        "id": "b",
        "label": "노래가 떠돈 경위를 먼저 묻는다",
        "result": "실마리를 찾지만 직접 답을 듣지 못한 상대가 거리를 둔다.",
        "command": "investigate"
      }
    ]
  },
  {
    "id": "fam-moth-in-dye",
    "title": "물든 손가락",
    "scene": "늦은 밤 {visitor}의 방문을 봤다는 소문이 난 뒤, 실제로 마주친 사람은 손가락을 물들인 염료를 생각해 낸다. 그날 내 집에서 쓰던 색과 같았다.",
    "theme": "affair",
    "roles": [
      "peer"
    ],
    "requires": {
      "minAge": 18
    },
    "choices": [
      {
        "id": "a",
        "label": "만남 자체만 인정한다",
        "result": "더 큰 거짓말은 피하나 둘만 아는 이야기를 공개하라는 압박이 따른다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "염료 가게의 판매 기록을 확인한다",
        "result": "개인 이야기를 드러내지 않고도 단서를 찾지만 소문이 먼저 돈다.",
        "command": "investigate"
      }
    ]
  },
  {
    "id": "fam-ownerless-vessels",
    "title": "아무도 갖지 않은 찻잔",
    "scene": "{place}의 부엌에서 쓰다 남은 잔 한 쌍이 발견된다. 각기 다른 방에 있던 잔이 언제 한 쌍이 되었는지 하인마다 이야기가 다르다.",
    "theme": "rumor",
    "roles": [
      "court"
    ],
    "choices": [
      {
        "id": "a",
        "label": "하인에게 더는 묻지 않는다",
        "result": "하인의 일상은 돌아오지만 잔에 얽힌 이야기는 계속 남는다."
      },
      {
        "id": "b",
        "label": "장부에서 잔부터 확인한다",
        "result": "사라진 물건의 내력은 밝힐 수 있으나 누군가는 조사를 신호로 받아들인다.",
        "command": "investigate"
      }
    ]
  },
  {
    "id": "fam-loom-shadow",
    "title": "베틀 곁에 남은 그림자",
    "scene": "{visitor}은 밤에 베틀방을 지나는 이가 자신을 닮았다는 소리를 처음 들었다고 한다. 그날 배우자는 멀리 있어야 했던 날이다.",
    "theme": "rumor",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "함께 그날을 되짚는다",
        "result": "공개하지 않고 맞춰 볼 수 있으나 잘못 기억한 고백을 의심받을 수 있다.",
        "command": "mediation",
        "delay": 1,
        "next": "fam-light-after-loom"
      },
      {
        "id": "b",
        "label": "베틀방을 비워 소문의 자리를 없앤다",
        "result": "말이 잠잠해질 수 있으나 염색 일을 하던 사람들이 갈 곳을 잃는다."
      }
    ]
  },
  {
    "id": "fam-false-posthumous",
    "title": "뒤늦게 올라온 이름",
    "scene": "{visitor}이 바친 제물 명단에는 선대의 자녀라는 낯선 이름이 있다. 글씨가 오래되어 이제 와 조작됐다고 하기에도 어렵다.",
    "theme": "rumor",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "명단과 혈연을 따로 살핀다",
        "result": "제사를 지킨 이의 수고를 지우지 않되 상속에는 아직 답하지 않는다.",
        "command": "investigate"
      },
      {
        "id": "b",
        "label": "처음부터 이름을 빼지 않는다",
        "result": "돌아가신 사람의 뜻을 인정하지만 산 사람은 몫을 요구할 수 있다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "fam-returning-blank",
    "title": "기록에 남은 빈 겨울",
    "scene": "{visitor}의 출생 기록에서 겨울 한 철만 표시가 없다. 어느 집에서 지냈는지 아는 유일한 어른은 말을 꺼내면 또 한 집 아이의 지위가 흔들린다고 한다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "가계 기록을 잠시 동결한다",
        "result": "한 아이만 먼저 불이익을 받지 않으나 집안의 결정이 모두 늦어진다.",
        "command": "investigate",
        "delay": 2,
        "next": "fam-season-closed-pages"
      },
      {
        "id": "b",
        "label": "출생과 부양 기록을 분리한다",
        "result": "보호받을 몫은 지키되 혈연의 순서는 여전히 공개적으로 다툰다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "fam-winter-sibling",
    "title": "겨울의 몫은 누가",
    "scene": "{visitor}은 선대가 남긴 땅 대신 사람들을 돌본 비용을 돌려 달라고 한다. 겨울마다 지출했어도 아무 증서도 없다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "증인 앞에서 일부를 먼저 갚는다",
        "result": "돌봄을 갚는 전례가 되나 다른 상속인이 증서 없는 특혜라 할 수 있다.",
        "command": "pay"
      },
      {
        "id": "b",
        "label": "경작권으로 갚고 땅은 합쳐 둔다",
        "result": "밭은 유지되나 오래 갈 약속을 다시 집안 장부에 적어야 한다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "fam-unnamed-pledge",
    "title": "문패 없는 약속",
    "scene": "{visitor}이 혈연인 사실은 이곳 누구도 모른다. 이름을 올리면 함께 먹고 살아온 가정의 집을 흔들 수 있다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "보호와 상속을 나눠 약속한다",
        "result": "당장 살 집은 마련되지만 가계의 지위는 미뤄진다.",
        "command": "conceal"
      },
      {
        "id": "b",
        "label": "관계를 증인 앞에서 인정한다",
        "result": "권리를 말할 길이 열리나 지금 가족은 자신들의 자리를 물어온다."
      }
    ]
  },
  {
    "id": "fam-cracked-resting-stone",
    "title": "두 시신을 위한 돌 하나",
    "scene": "{visitor}은 한쪽 묘역이 무너져 선대 두 사람을 같은 묘역에 모셔 달라 한다. 살아 있을 때 두 사람은 서로 한마디도 섞지 않았다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "모실 자리는 나누되 돌은 함께 쓴다",
        "result": "공동 비용은 아끼지만 가족들은 화해로 받아들일지 모른다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "이전 묘역을 각각 보수한다",
        "result": "마지막 뜻을 존중하나 당장 들 비용이 크게 늘어난다.",
        "command": "pay"
      }
    ]
  },
  {
    "id": "fam-counterfeit-marks",
    "title": "선생의 빗금",
    "scene": "{visitor}이 아이의 글공부 기록을 가져왔는데, 어려운 글마다 선생 특유의 빗금이 찍혀 있다. 가르친 표시인지 대신 적은 건지 모호하다.",
    "theme": "education",
    "roles": [
      "court"
    ],
    "choices": [
      {
        "id": "a",
        "label": "아이와 선생 각자의 글을 받아본다",
        "result": "사실은 가릴 수 있으나 아이는 시험으로 느낀다.",
        "command": "investigate"
      },
      {
        "id": "b",
        "label": "다른 분야도 함께 배울 기회를 준다",
        "result": "재능을 넓힐 수 있지만 기존 선생의 체면은 상한다.",
        "command": "appointGuardian"
      }
    ]
  },
  {
    "id": "fam-smaller-reed",
    "title": "가는 갈대붓",
    "scene": "{visitor}은 아이가 더 가는 붓으로 작은 글자를 쓰는 재주를 보이지만, 집안은 사람 앞에서 말하는 법을 먼저 배우게 하자고 한다.",
    "theme": "education",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "글 솜씨를 먼저 키운다",
        "result": "아이의 관심을 살리나 가문이 바라는 후계자 수업은 늦어진다.",
        "command": "appointGuardian"
      },
      {
        "id": "b",
        "label": "사람에게 읽어주는 법을 함께 배운다",
        "result": "두 과목이 만나지만 아이에게는 할 일이 더 늘어난다."
      }
    ]
  },
  {
    "id": "fam-chamber-chronicle",
    "title": "궁의 역사와 집의 역사",
    "scene": "{visitor}이 궁에서 쓴 연대기를 아이의 첫 책으로 보내왔다. 우리 집에서 전해온 이야기에서 자랑하던 공이 한 줄도 없다.",
    "theme": "education",
    "roles": [
      "liege"
    ],
    "choices": [
      {
        "id": "a",
        "label": "두 기록을 나란히 읽힌다",
        "result": "아이는 관점의 차이를 배우나 상전에게 책의 내용을 의심받기도 한다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "궁의 기록부터 배우고 집안 사료는 따로 둔다",
        "result": "눈앞의 예절은 지키나 아이가 두 번째 기록을 만나지 못할 수 있다."
      }
    ]
  },
  {
    "id": "fam-unattended-figures",
    "title": "주인 없는 계산판",
    "scene": "{visitor}이 아이를 창고에 혼자 두면 수를 배우지만 탈난 물자를 본다고 걱정한다.",
    "theme": "education",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "믿을 만한 감독과 장부를 함께 준다",
        "result": "아이는 실제 일로 배우되 그 감독에게 권한이 몰린다.",
        "command": "appointGuardian"
      },
      {
        "id": "b",
        "label": "계산판만 학교에 두고 현장은 나중에 본다",
        "result": "문제와 부담을 앞당기지 않지만 아이의 호기심은 식을 수 있다."
      }
    ]
  },
  {
    "id": "fam-flooded-long-room",
    "title": "물이 찬 긴 방",
    "scene": "물에 잠긴 {place}의 긴 방을 다시 쓰려 한다. {visitor}은 자기 집안 식솔을 들일 공간만이라도 먼저 내 달라 한다.",
    "theme": "estate",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "가족 먼저, 수리 비용은 공동 부담",
        "result": "가까운 사람은 돕지만 집안을 위해 공적 자재를 썼다는 비판이 나온다.",
        "command": "pay"
      },
      {
        "id": "b",
        "label": "마을 순번대로 수리한다",
        "result": "마을의 신뢰를 지키나 배우자의 약속은 깨진다."
      }
    ]
  },
  {
    "id": "fam-hidden-tree-count",
    "title": "살아 있는 나무만",
    "scene": "{visitor}은 돌아가신 주인이 과수원을 셀 때 죽은 나무 자리까지 값에 넣었다고 주장한다.",
    "theme": "estate",
    "roles": [
      "peer"
    ],
    "choices": [
      {
        "id": "a",
        "label": "한 차례 결실까지 나눠 관리한다",
        "result": "값을 판단할 수 있지만 공동 책임을 한철 더 져야 한다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "살아 있는 나무만 당장 나눈다",
        "result": "상속은 끝나지만 빈 자리의 미래 가치는 사라진다."
      }
    ]
  },
  {
    "id": "fam-uninvited-widow",
    "title": "식솔 명단의 마지막",
    "scene": "{visitor}은 배우자가 떠난 뒤에도 일꾼 식솔 명단에 남겨 달라고 한다. 밭을 담보로 일하던 계약은 고인이 맺었다.",
    "theme": "estate",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "살림과 계약을 따로 갱신한다",
        "result": "내부 사람의 지위는 유지하되 빚의 범위는 새로 협의한다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "당분간 옛 계약을 연장한다",
        "result": "겨울 일을 넘기지만 빚과 고용이 계속 엉킨다."
      }
    ]
  },
  {
    "id": "fam-two-reeds-lease",
    "title": "갈대 두 줄의 거리",
    "scene": "{visitor}이 {place}의 경계에서 지적한 갈대가 언제의 것인지 누구도 확신하지 못한다. 빈 땅은 마을 아이들이 장작을 모으던 곳이다.",
    "theme": "estate",
    "roles": [
      "vassal"
    ],
    "choices": [
      {
        "id": "a",
        "label": "빈 터를 공동으로 쓰게 하고 경계를 재확인한다",
        "result": "생활 터전은 남으나 두 영주가 세금 몫을 논쟁한다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "예전 경작 흔적만 기준으로 판정한다",
        "result": "기준은 명확하지만 주민의 일상은 기록 밖에 놓인다."
      }
    ]
  },
  {
    "id": "fam-alone-at-sixth-house",
    "title": "여섯째 집의 제자",
    "scene": "{visitor}이 아이에게 새 스승을 소개한다. 집안의 충성스러운 스승 다섯 명을 먼저 만나라는 관례와 어긋난다.",
    "theme": "education",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "새 스승에게 한 철 맡긴다",
        "result": "아이와 스승에게 기회가 생기나 기존 신임 관계에 금이 간다.",
        "command": "appointGuardian"
      },
      {
        "id": "b",
        "label": "스승들이 수업을 번갈아 맡게 한다",
        "result": "가르침은 다양해지지만 누가 아이의 성장을 책임지는지 모호하다."
      }
    ]
  },
  {
    "id": "fam-hearth-of-service",
    "title": "아궁이를 물려줄 사람",
    "scene": "{visitor}은 선대의 저택을 물려받되 그곳에서 일한 사람들과 새 약정을 맺겠다고 한다. 누군가는 예전부터 정해진 거처를 뺏길까 두려워한다.",
    "theme": "estate",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "상속 증서에 거처를 보장한다",
        "result": "집안은 사람을 지키지만 새 주인이 재정을 꾸리기 어려워진다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "한 해 동안 옛 조건을 이어간다",
        "result": "정리할 시간은 생기지만 새 주인에게 이후 결정권이 모인다."
      }
    ]
  },
  {
    "id": "fam-repaired-knot-end",
    "title": "고쳐 묶은 끝",
    "scene": "{visitor}은 별거한 뒤 두 집을 이어주던 끈을 원래처럼 묶지 말자고 한다. 관계를 끝낼 수는 있어도 양가가 어긴 약속까지 사라지지는 않는다.",
    "theme": "marriage",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "잔여 약속부터 정리하고 헤어진다",
        "result": "감정은 더 오래 얽히지만 지킬 의무와 끝낼 의무를 정한다.",
        "command": "breakMarriage",
        "delay": 3,
        "next": "fam-unreturned-gifts"
      },
      {
        "id": "b",
        "label": "둘이 함께 새 조건을 제시한다",
        "result": "관계를 회복할 여지는 생기지만 두 집안의 기대가 되살아난다.",
        "command": "reconcile"
      }
    ]
  },
  {
    "id": "fam-hidden-handoff",
    "title": "글을 버린 손",
    "scene": "{visitor}이 확실히 알아본 것은 종이를 찢어버린 손뿐이다. 그 손이 쓴 사람인지 전하는 사람인지는 끝내 보이지 않았다.",
    "theme": "rumor",
    "roles": [
      "court"
    ],
    "choices": [
      {
        "id": "a",
        "label": "혐의자 명단을 만들지 않는다",
        "result": "누구도 믿음 없이 처벌하지 않으나 소문을 반박할 말을 구하기 어렵다."
      },
      {
        "id": "b",
        "label": "먼저 편지를 건넨 사람부터 확인한다",
        "result": "관계망의 단서는 생기지만 궁정의 사적 약속이 드러날 수 있다.",
        "command": "investigate"
      }
    ]
  },
  {
    "id": "fam-abandoned-theatre",
    "title": "문 닫힌 연희판",
    "scene": "잔치가 끝나 배우들이 가고 나자 {visitor}이 내게 다른 이에게는 말하지 못한 마음을 털어놓는다. 혼인 서찰이 이미 오가는 집도 있다.",
    "theme": "affair",
    "roles": [
      "peer",
      "foreign"
    ],
    "requires": {
      "minAge": 18,
      "minOpinion": 25
    },
    "choices": [
      {
        "id": "a",
        "label": "나도 같은 마음이라고 답한다",
        "result": "두 사람이 가까워지지만 비밀일수록 각자의 공적 약속과 어긋날 위험이 있다.",
        "command": "beginAffair",
        "risk": 0.28
      },
      {
        "id": "b",
        "label": "이야기를 들어준 것으로 끝낸다",
        "result": "앞으로도 서로 얼굴을 볼 수 있지만, 이전처럼 편하게 말할 수는 없다."
      }
    ]
  },
  {
    "id": "fam-leave-the-letters",
    "title": "편지에 남을 계절",
    "scene": "{visitor}은 {place}를 떠나며 마지막 편지를 다음 봄에 열어달라고 한다. 둘 사이에서 오가던 말이 계속될지 거기서 끝날지 지금은 알 수 없다.",
    "theme": "affair",
    "roles": [
      "peer",
      "foreign"
    ],
    "requires": {
      "minAge": 18
    },
    "choices": [
      {
        "id": "a",
        "label": "이제 편지는 멈추자고 답한다",
        "result": "관계는 정리되나 끝내 전하지 못한 말이 남는다."
      },
      {
        "id": "b",
        "label": "봄까지 편지를 지킨다",
        "result": "사이는 이어지지만 옛 소문이 다시 붙을 여지가 있다.",
        "command": "conceal"
      }
    ]
  },
  {
    "id": "fam-path-to-festival",
    "title": "둘만 걷던 길",
    "scene": "{visitor}은 다른 사람과 내가 걸었다는 길이, 우리가 처음 잔치에 함께 가던 길이었다고 말한다. 무엇을 했는지보다 왜 거기에 갔는지가 궁금하다고 한다.",
    "theme": "affair",
    "roles": [
      "spouse"
    ],
    "requires": {
      "minAge": 18
    },
    "choices": [
      {
        "id": "a",
        "label": "그날 숨겼던 일만 말한다",
        "result": "사실을 들을 여지가 생기지만 관계를 다시 쌓을 시간은 필요하다.",
        "command": "reconcile"
      },
      {
        "id": "b",
        "label": "앞으로 행선지를 대조하지 말자 한다",
        "result": "사생활의 경계는 지키지만 배우자는 화해보다 거리두기로 듣는다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "fam-final-day-hidden-child",
    "title": "돌아가야 할 사람",
    "scene": "{visitor}은 오늘 안에 만나자는 약속을 취소한다. 돌봐야 하는 아이에게 자신의 행선지를 사실대로 말하는 편이 낫겠다고 결심했다.",
    "theme": "affair",
    "roles": [
      "peer",
      "foreign"
    ],
    "requires": {
      "minAge": 18
    },
    "choices": [
      {
        "id": "a",
        "label": "이 만남을 여기서 그만둔다",
        "result": "마음을 주고받은 사실은 남아도 다른 책임을 몰래 미루지는 않는다."
      },
      {
        "id": "b",
        "label": "만남을 멈추고 편지만 남긴다",
        "result": "부담은 줄지만 약속을 끝냈는지 미룬 건지 명확하지 않다.",
        "command": "conceal"
      }
    ]
  },
  {
    "id": "fam-rival-defends-stranger",
    "title": "의심 앞에 선 라이벌",
    "scene": "내게 늘 각을 세우던 {visitor}이 {place}에서 떠도는 이야기는 자신이 지어낸 것이 아니라고 말하고, 소문의 당사자를 몰아세우지 말라고 덧붙인다.",
    "theme": "rumor",
    "roles": [
      "peer"
    ],
    "choices": [
      {
        "id": "a",
        "label": "그 말을 당사자에게 전한다",
        "result": "뜻밖의 지지가 생기나 내가 의견을 바꾼 이유에 관심이 쏠린다.",
        "command": "friendship"
      },
      {
        "id": "b",
        "label": "라이벌의 증언을 서기로 남긴다",
        "result": "나중에 근거는 생기지만 타이르던 말이 증언으로 굳어진다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "fam-uncarved-sign",
    "title": "아직 새기지 않은 글자",
    "scene": "명패를 새기는 사람 {visitor}이 미리 새겨두라던 직함 하나를 아직 비워뒀다. 그 글자가 들어가면 새 혼인이 임박했다고 다들 믿게 된다.",
    "theme": "rumor",
    "roles": [
      "court"
    ],
    "choices": [
      {
        "id": "a",
        "label": "빈 상태로 둘 것을 명한다",
        "result": "근거 없는 발표는 막지만 장인에게 소문을 숨긴다는 의심이 쏠린다.",
        "command": "conceal"
      },
      {
        "id": "b",
        "label": "틀린 예약임을 내가 알린다",
        "result": "장인을 보호하지만 예정이 없었다는 내 말도 가문의 입장이 된다."
      }
    ]
  },
  {
    "id": "fam-names-of-messengers",
    "title": "상전이 요구한 이름",
    "scene": "{visitor}이 자신에 관한 나쁜 얘기를 처음 전한 이의 이름을 알려 달라고 한다. 내게 말한 사람은 도리어 소문을 멈추려 했다.",
    "theme": "rumor",
    "roles": [
      "liege"
    ],
    "choices": [
      {
        "id": "a",
        "label": "말의 내용만 전달한다",
        "result": "믿고 알린 이를 보호하지만 상전은 정보가 가려졌다고 여긴다.",
        "command": "conceal"
      },
      {
        "id": "b",
        "label": "상전과 증인의 입회 자리를 마련한다",
        "result": "발언을 고칠 기회가 있지만 증인은 내게 다시 말하지 않을 수 있다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "fam-child-copy-of-genealogy",
    "title": "아이의 가계도",
    "scene": "{visitor}이 아이가 연습 삼아 그린 가계도에서 비어 있던 가지에 이름 하나가 연필 대신 먹으로 또렷이 적혔다고 알려왔다.",
    "theme": "rumor",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "그림을 그린 까닭을 조용히 묻는다",
        "result": "아이는 설명할 수 있지만 어른들의 비밀을 아이가 감당하게 된다.",
        "command": "investigate"
      },
      {
        "id": "b",
        "label": "지금은 아이의 그림으로 남겨 둔다",
        "result": "그림은 증거가 아님을 지키되 나중에 다른 손에 들어갈지 모른다."
      }
    ]
  },
  {
    "id": "fam-no-borrowed-voice",
    "title": "다른 사람의 울음",
    "scene": "{visitor}은 혼례 전날 밤의 울음이 신부의 것이 아니라, 그 방을 지키던 사람의 것이라 증언한다. 혼인을 반대한다는 소문은 이미 멀리 갔다.",
    "theme": "rumor",
    "roles": [
      "court"
    ],
    "choices": [
      {
        "id": "a",
        "label": "두 사람의 사정이 다르다고 밝힌다",
        "result": "당사자의 뜻을 바로잡지만 울었던 사람의 사생활이 화제가 된다."
      },
      {
        "id": "b",
        "label": "소문 대신 두 집안의 새 확인서를 받는다",
        "result": "혼인의 의사는 분명해져도 그날의 울음에 관해선 끝내 말하지 않는다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "fam-interpreter-fare",
    "title": "통역의 돌아가는 품삯",
    "scene": "{visitor}이 두 맺어진 집이 정기적으로 만날 통역의 품삯을 한쪽만 부담하는 건 혼례 예법이 아니라 거래 같다고 말한다.",
    "theme": "marriage",
    "roles": [
      "foreign"
    ],
    "choices": [
      {
        "id": "a",
        "label": "두 집이 계절마다 번갈아 품삯을 댄다",
        "result": "동등하게 출발하지만, 오는 날을 정하는 데 더 많은 합의가 필요하다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "통역 몫을 예물에서 떼어 둔다",
        "result": "첫해는 마련되지만 선물의 일부를 비용으로 바꿨다는 불만이 생긴다.",
        "command": "pay"
      }
    ]
  },
  {
    "id": "fam-no-marriage-gatemate",
    "title": "열어 줄 문을 고르다",
    "scene": "{visitor}은 혼인 제안 자체를 거절하고, 그래도 오래 함께 일해온 두 집의 거래는 계속하고 싶다고 말한다.",
    "theme": "marriage",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "혼인과 거래를 분리해 답한다",
        "result": "아무도 강요받지 않지만 전처럼 각별한 조건은 갱신하기 어렵다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "한때 새 거래도 맺지 않는다",
        "result": "상대가 혼인 약속을 피할 시간을 벌지만 함께 일하던 사람들의 생계가 묶인다."
      }
    ]
  },
  {
    "id": "fam-riverboat-separated",
    "title": "따로 타는 두 배",
    "scene": "별거를 제안한 {visitor}은 {place}의 나루에 나란히 설 배를 예약해뒀다. 잔치 때 선물받은 물건을 양가 집에 돌려놓기 위해서다.",
    "theme": "marriage",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "되돌릴 물건 목록부터 만든다",
        "result": "서로의 짐을 섞지 않지만 기록이 남아 관계를 다시 봉합하기 어렵다.",
        "command": "breakMarriage"
      },
      {
        "id": "b",
        "label": "같은 배로 먼저 한 집을 찾아간다",
        "result": "일방 통보는 피하지만 어느 집을 먼저 가는지부터 민감해진다.",
        "command": "reconcile"
      }
    ]
  },
  {
    "id": "fam-two-apprentices-betrothal",
    "title": "잔치보다 두 제자의 자리",
    "scene": "{visitor}은 집안끼리 약조한 혼례 전에 아이들의 배움이 끝날 계절만 기다려달라 한다. 상대 집은 기술을 일찍 공유하기로 한 줄 알고 있다.",
    "theme": "marriage",
    "roles": [
      "peer",
      "vassal"
    ],
    "choices": [
      {
        "id": "a",
        "label": "훈련의 남은 기간을 약정에 덧붙인다",
        "result": "배움의 속도는 지키지만 혼례를 미뤘다는 말은 멈추지 않는다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "해당 기술을 함께 배울 자리를 먼저 마련한다",
        "result": "기술 교류는 앞당기되 혼례가 다시 별도 약속이 된다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "fam-mourning-lent-timber",
    "title": "빌려온 상여 틀",
    "scene": "상속을 놓고 맞선 {visitor}이 장례에 쓴 나무는 고인의 것이 아니라 먼 집에서 빌린 것이라 말한다. 지불 장부에는 장례 비용으로 이미 올라 있다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "물건을 돌려준 뒤 비용을 다시 센다",
        "result": "장례에 손을 보탠 사람은 제대로 대접받지만 계산을 다시 열어야 한다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "장부를 유지하고 가문 이름으로 나무를 갚는다",
        "result": "상속은 앞서가지만 가문의 금고가 오래된 실수를 떠안는다.",
        "command": "pay"
      }
    ]
  },
  {
    "id": "fam-empty-seal-museum",
    "title": "빌려준 인장의 주인",
    "scene": "상전 {visitor}이 집안의 공신에게 오래 빌려준 인장을 돌려받고 싶다고 한다. 내가 물려받을 책상 서랍에 몇 계절째 들어 있었다.",
    "theme": "succession",
    "roles": [
      "liege"
    ],
    "choices": [
      {
        "id": "a",
        "label": "인장과 관직의 공을 따로 적는다",
        "result": "인장은 상전에게 돌아가나 집안의 공로만 문서에 남아 다툼이 생길 수 있다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "인장 사용 때마다 증인을 붙인다",
        "result": "당장 반환은 미뤄지지만 내 결정마다 손이 더 필요하다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "fam-far-side-sibling",
    "title": "강 건너 맞절한 형제",
    "scene": "{visitor}은 먼 땅에 남아 있던 손윗사람도 이번 상속의 소식을 듣는 게 맞다고 말한다. 그 사람의 거처는 이제 다른 나라 안이다.",
    "theme": "succession",
    "roles": [
      "foreign",
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "먼 데에도 알리고 답을 기다린다",
        "result": "권리를 박탈하지 않으나 상대국이 가족 문제의 통로가 된다."
      },
      {
        "id": "b",
        "label": "먼 곳의 몫은 보관하고 나머지만 나눈다",
        "result": "지금 살림은 진행되지만 그 사람이 돌아오면 조건이 다시 열릴 수 있다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "fam-cured-then-minor",
    "title": "살아 돌아온 상속인",
    "scene": "긴 병으로 자리에서 물러났던 {visitor}이 다시 {place}에 왔다. 그동안 후계자로 큰 아이는 곧 자신의 첫 제향을 맡기로 했다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "법통과 이미 배운 의무를 갈라준다",
        "result": "상속인을 되돌리되 아이에게 의례의 역할이 남는다."
      },
      {
        "id": "b",
        "label": "올해만 지금의 순서를 유지한다",
        "result": "급한 변화를 막지만 누군가는 이것을 영구 양보로 읽는다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "fam-skilled-with-earth",
    "title": "흙 묻은 손을 칭찬하다",
    "scene": "{visitor}이 아이를 불러 제기 그림에 색을 칠하라 했다가, 아이가 직접 흙을 골라 그릇을 만들어왔다.",
    "theme": "education",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "도공을 찾아 한 계절 배운다",
        "result": "아이의 재주를 살리나 집안이 정해둔 공부는 그동안 밀린다.",
        "command": "appointGuardian"
      },
      {
        "id": "b",
        "label": "제기에 쓸 작은 물건부터 맡긴다",
        "result": "지금 배운 것을 실무로 이어가지만 장인의 일과 집안 공부가 뒤섞인다."
      }
    ]
  },
  {
    "id": "fam-alphabet-in-mud",
    "title": "진흙판의 다른 글",
    "scene": "{visitor}이 다른 나라의 장부에서 쓰는 물품 표시를 아이에게 가르쳐줬다. 아직 어른들끼리도 교역 조건이 쉽사리 맞지 않는 때다.",
    "theme": "education",
    "roles": [
      "foreign",
      "court"
    ],
    "choices": [
      {
        "id": "a",
        "label": "다른 표기도 배우고 우리 표기와 함께 기록한다",
        "result": "눈이 넓어지지만 이웃 나라의 규칙을 먼저 받든다는 비판이 생긴다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "거래 기록을 맡길 날까지 그 공부를 미룬다",
        "result": "지금 규칙은 유지되나 나중에 필요한 기술을 놓칠 수 있다."
      }
    ]
  },
  {
    "id": "fam-actual-free-afternoon",
    "title": "돌려받은 오후",
    "scene": "{visitor}은 아이에게 글과 승마 사이의 짧은 오후까지 과제를 주면 더는 놀 시간이 없다고 지적한다.",
    "theme": "education",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "일주일에 한 번은 성적을 묻지 않는다",
        "result": "아이는 쉴 틈을 얻고 스승은 진도를 맞추는 부담을 진다.",
        "command": "reconcile"
      },
      {
        "id": "b",
        "label": "수업을 하나 덜되 그 선택은 아이가 하게 한다",
        "result": "의견을 말할 기회가 생기지만 아이가 택한 손실도 실제가 된다."
      }
    ]
  },
  {
    "id": "fam-teacher-asks-her-due",
    "title": "스승이 사는 집",
    "scene": "{visitor}은 올해 품삯을 받지 못하면 한동안 {place}를 떠나야 한다고 털어놓는다. 아이는 가족보다 그 사람에게 먼저 속내를 말해 왔다.",
    "theme": "education",
    "roles": [
      "court"
    ],
    "choices": [
      {
        "id": "a",
        "label": "밀린 품삯을 내가 챙긴다",
        "result": "익숙한 스승은 남지만 공동 장부로 낼 비용을 개인이 막아낸 셈이다.",
        "command": "pay"
      },
      {
        "id": "b",
        "label": "다른 곳에서 가르치는 날을 함께 정한다",
        "result": "스승의 생활과 아이의 정을 모두 챙기되 오가는 일정이 필요하다.",
        "command": "appointGuardian"
      }
    ]
  },
  {
    "id": "fam-same-market-twice",
    "title": "두 번 들어온 물건",
    "scene": "{visitor}이 내 창고에 있던 물레를 시장에서 값을 주고 다시 샀다며 영수증을 보여준다. 우리 쪽에서는 담보로 잠시 내줬다고 알고 있었다.",
    "theme": "estate",
    "roles": [
      "peer"
    ],
    "choices": [
      {
        "id": "a",
        "label": "매도·담보 기록을 나란히 확인한다",
        "result": "물레를 되찾을지 확정하기 전까지 양쪽 일손이 빈다.",
        "command": "investigate"
      },
      {
        "id": "b",
        "label": "구입금을 갚고 물레를 가져온다",
        "result": "일은 계속되나 누구의 말이 틀렸는지 끝내 남지 않는다.",
        "command": "pay"
      }
    ]
  },
  {
    "id": "fam-masters-room-two",
    "title": "주인방은 두 칸이 아니오",
    "scene": "서로 별거 중인 두 사람이 모두 {place}의 창고를 자기 편이 관리해야 한다고 한다. {visitor}은 어느 편이 오든 창고지기는 한 명이라고 말한다.",
    "theme": "estate",
    "roles": [
      "vassal"
    ],
    "choices": [
      {
        "id": "a",
        "label": "두 사람의 요청을 함께 기록하고 독립 관리인을 둔다",
        "result": "창고가 멈추진 않지만 양가 모두 자기 권한을 내려놓아야 한다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "창고별로 책임을 갈라준다",
        "result": "빨리 합의할 수 있지만 한쪽의 보릿값이 오르면 협상은 다시 열린다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "fam-ring-that-leased-field",
    "title": "반지 한 짝의 품삯",
    "scene": "{visitor}은 사별한 사람의 반지를 대신 맡아 그 집 밭의 품삯을 정산해왔다고 한다. 상속인은 반지만 돌려받으면 끝이라 생각한다.",
    "theme": "estate",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "물건과 정산을 함께 인계한다",
        "result": "채권과 채무도 새 손으로 넘어가니 신고하지 않은 품삯을 드러낸다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "지난 정산부터 끝내고 반지를 받는다",
        "result": "상속인은 깨끗한 몫을 받지만 품삯을 관리한 사람에게 수고가 더 남는다."
      }
    ]
  },
  {
    "id": "fam-borrowed-house-without-door",
    "title": "문을 떼도 집은 남는다",
    "scene": "두 집안이 갈라서며 {visitor}은 집 자체가 아니라 자신의 가문에서 달아준 문을 돌려 달라고 한다. 당장 이곳에는 일하는 이들이 살고 있다.",
    "theme": "estate",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "같은 값을 치르고 지금 문을 남긴다",
        "result": "사람들 거처는 지키되 별거 비용이 늘어난다.",
        "command": "pay"
      },
      {
        "id": "b",
        "label": "대신 쓸 문을 마련할 때까지 기다려달라 한다",
        "result": "현금은 아끼지만 가족들이 열고 닫는 일이 계속 남의 손에 걸린다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "fam-where-the-witness-sat",
    "title": "전에 앉던 자리",
    "scene": "{visitor}이 어떤 혼인 계약이 깨진 날 자신은 그 자리에 없다는 증언을 해달라고 한다. 나 역시 그 자리에 있었는지 확실히 기억나지 않는다.",
    "theme": "rumor",
    "roles": [
      "peer"
    ],
    "choices": [
      {
        "id": "a",
        "label": "기억하는 것만 적는다",
        "result": "확실하지 않은 사실은 남기지 않지만 기대했던 호의는 받지 못한다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "자리를 기억하는 사람을 같이 찾는다",
        "result": "확인할 기회는 생기지만 그날의 약속이 주변에 다시 알려진다.",
        "command": "investigate"
      }
    ]
  },
  {
    "id": "fam-sealed-memory",
    "title": "흙보다 늦게 온 증인",
    "scene": "편지 봉인에 쓴 흙은 {place}에서 흔치 않지만 장인 {visitor}의 지난 거래 장부에도 남아 있다. 어떤 관계의 증거라 믿던 물건이 두 집에서 모두 쓰였던 셈이다.",
    "theme": "affair",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "증거에서 봉인을 뺀다",
        "result": "남은 정황만 보기로 한다. 결론을 먼저 원하던 사람은 한동안 기다려야 한다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "함께 소문의 출처를 확인한다",
        "result": "해명을 둘이 나눠 하되 어느 집이 처음 말을 꺼냈는지 놓고 다시 마음을 써야 한다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "fam-light-after-loom",
    "title": "베틀 옆의 새 등",
    "scene": "그날의 일을 맞춰 보던 {visitor}은 베틀방을 지나는 뒷모습을 본 사람이 등을 껐다 켠 순간 누구였는지 놓쳤다고 한다.",
    "theme": "rumor",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "등을 밝히고 그 길은 그대로 둔다",
        "result": "일하는 사람은 앞으로 안심하지만 의심받던 날의 답은 없다.",
        "command": "pay"
      },
      {
        "id": "b",
        "label": "가족이 먼저 소문에 답하는 자리를 정한다",
        "result": "같은 얘기를 정리하되 어느 말까지 사적인지는 계속 합의해야 한다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "fam-season-closed-pages",
    "title": "같은 겨울의 두 기록",
    "scene": "기록을 멈춘 뒤 {visitor}이 같은 계절에 쓴 두 장부를 가져왔다. 한쪽은 식솔로, 다른 한쪽은 손님으로 아이를 셌다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "혈연과 보살핀 집을 나눠 적는다",
        "result": "아이를 돌본 이름들은 보존하지만 혈연에 따른 몫은 여전히 별도 판정을 기다린다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "겨울의 실제 증인을 더 찾는다",
        "result": "서류보다 기억을 듣지만, 배우자와 후계자가 다시 기다려야 한다.",
        "command": "investigate"
      }
    ]
  },
  {
    "id": "fam-unreturned-gifts",
    "title": "돌려준 끈, 남겨둔 값",
    "scene": "결별 약속을 마친 뒤 {visitor}이 가문의 오래된 끈을 돌려보냈다. 함께 경작한 땅의 마지막 수확은 아직 구분되지 않았다.",
    "theme": "marriage",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "마지막 수확만 함께 결산한다",
        "result": "이후의 관계는 다시 맺지 않으면서도 각 집의 노동을 나눠 계산한다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "값으로 정해 각자의 장부를 닫는다",
        "result": "한 번에 끝낼 수 있지만 올해 수확이 어렵다면 어느 한쪽은 값을 더 쳤다고 느낀다.",
        "command": "pay"
      }
    ]
  }
];
