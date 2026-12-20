export const familyWave3 = [
  {
    "id": "w3f-wet-paper-child",
    "title": "젖어서 남은 세 글자",
    "scene": "비를 맞은 아이의 편지에서 세 글자만 남았다. {visitor}은 그것을 불손한 말로 읽지만, 아이는 읽지 못하는 친구에게 물건을 찾을 단서를 적었다고 한다.",
    "theme": "education",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "친구가 어떻게 읽었는지 묻는다",
        "result": "글자를 바르게 쓰는 것과 뜻을 전하는 것이 다르다는 점을 배운다. 친구까지 불려온 이유는 설명해야 한다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "새 종이에 다시 적을 기회를 준다",
        "result": "그림과 글을 섞어 뜻을 설명하지만 처음 편지가 왜 오해를 샀는지는 묻지 않는다."
      }
    ]
  },
  {
    "id": "w3f-mourning-school-open",
    "title": "상중에도 열리는 수업",
    "scene": "{visitor}은 집안 상이 끝날 때까지 아이의 수업을 미루려 했다. 아이는 함께 공부하던 친구들이 매일 짧게 들르면 상을 치르는 집에도 말할 사람이 생긴다고 한다.",
    "theme": "education",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "수업을 쉬되 친구의 방문은 받는다",
        "result": "상례는 조용히 치르고 아이도 혼자 있지 않는다. 다만 친구들은 고인의 집에서 어떻게 행동해야 할지 어렵다.",
        "command": "reconcile"
      },
      {
        "id": "b",
        "label": "공부할 곳을 바깥 마당으로 옮긴다",
        "result": "배움은 이어지지만 아이가 집안일에 마음을 두지 않는다는 말이 돈다."
      }
    ]
  },
  {
    "id": "w3f-learner-counts-silence",
    "title": "아무도 대답하지 않은 수업",
    "scene": "{visitor}은 아이들 모두가 물음에 답하지 못했다고 한다. 나중에 한 아이는 문제가 어려웠던 게 아니라 먼저 답하면 이긴 집안의 자녀만 뽐낼 수 있는 방식이었다고 털어놓는다.",
    "theme": "education",
    "roles": [
      "court"
    ],
    "choices": [
      {
        "id": "a",
        "label": "답을 이름 없이 함께 모은다",
        "result": "말 못 하던 아이가 참여하지만 누가 발언하는 훈련을 하는지는 확인하기 어렵다.",
        "command": "record",
        "delay": 3,
        "next": "w3f-anonymous-reed-letter"
      },
      {
        "id": "b",
        "label": "가문별 순서를 없애고 매번 돌려 맡긴다",
        "result": "공개 발언 기회는 생기나 먼저 답하던 가문에서 특권을 잃었다고 여긴다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w3f-failed-first-price",
    "title": "처음 깎아준 값",
    "scene": "{visitor}은 아이가 셈을 잘하는데도 첫 장사에서 손해를 봤다고 말한다. 물건을 깎아 준 상대가 지난겨울 우리 일을 도왔던 사람이라는 사실은 밖에 알리지 않았다.",
    "theme": "education",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "친절과 손실을 모두 장부에 적게 한다",
        "result": "아이는 수고를 갚는 법과 가격을 정하는 일이 다름을 배운다. 도와줬던 집의 이름은 남는다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "할인 이유는 아이와 나만 알아둔다",
        "result": "마음을 펼 여지는 있지만 다른 일꾼에게 가격이 들쑥날쑥 보인다.",
        "command": "conceal"
      }
    ]
  },
  {
    "id": "w3f-tutor-leaves-students",
    "title": "스승이 남긴 반쪽 목록",
    "scene": "{visitor}은 아이들이 다 읽기 전에 고을을 옮기게 되었다며 읽어야 할 이야기 대신 ‘아직 만나지 못한 사람들’ 목록을 남긴다.",
    "theme": "education",
    "roles": [
      "court"
    ],
    "choices": [
      {
        "id": "a",
        "label": "목록에 적힌 첫 사람을 찾아간다",
        "result": "배우는 길은 열리지만 이전 가르침과 다른 관습을 만날 수 있다."
      },
      {
        "id": "b",
        "label": "스승에게 마지막 수업 하나를 청한다",
        "result": "하던 공부는 마무리되지만 멀리 갈 준비를 하는 스승에게 부담을 더한다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w3f-no-gifts-for-lessons",
    "title": "배움에 따라온 바구니",
    "scene": "{visitor}이 데려온 아이의 첫 수업이 끝나자 옆집 사람이 과일 바구니를 내밀었다. 다음부터 자기 아이도 똑같은 날에 봐 달라는 뜻인지, 기다려 온 일을 고마워하는 것인지 묻기 어렵다.",
    "theme": "education",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "수업하는 집 모두에게 같은 규칙을 알린다",
        "result": "대가성은 줄지만 그 집이 호의를 의심받았다고 느낄 수 있다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "과일은 모두에게 나누되 수업과 관계없음을 밝힌다",
        "result": "뜻은 살리지만 다른 사람이 비슷한 선물을 준비하지 않을 거라 기대할 순 없다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w3f-aunt-repairs-sandal",
    "title": "섬에서 돌아온 짚신",
    "scene": "{visitor}은 멀리 돌아온 아이의 짚신을 당장 기워준다. 아이는 새 신발을 바라는 대신 다시 떠날 때 그 사람과도 인사할 기회를 달라고 한다.",
    "theme": "family",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "마지막 인사를 갈 수 있게 돕는다",
        "result": "한 사람이 여러 곳을 집으로 여길 수 있음을 인정한다. 다시 보내는 집은 한번 더 마음을 써야 한다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "가고 싶으면 다음 계절에도 갈 수 있다고 약속한다",
        "result": "당장은 자리를 잡지만 약속을 기억하고 지키는 일은 어른들 몫이 된다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w3f-guardian-at-harvest",
    "title": "수확철의 서명",
    "scene": "{visitor}은 아이의 후견인을 맡았지만 수확철엔 아이 몫도 자기 집 일꾼처럼 대했음을 뒤늦게 인정한다. 아이는 일이 싫기보다 받을 몫을 자기도 알고 싶어 한다.",
    "theme": "family",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "아이가 알아볼 말로 일을 나눈다",
        "result": "일은 이어지고 맡을 몫이 분명해진다. 다만 후견인이 봐주던 일부 일이 드러난다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "한 철은 배우는 일만 맡긴다",
        "result": "일터에서 물러날 시간은 생기나 다른 아이들의 부담이 늘어난다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w3f-second-house-ambassador",
    "title": "두 번째 집의 첫 사절",
    "scene": "어릴 적 다른 가문에서 큰 {visitor}이 그 집에서 처음 온 사절의 뜻을 자기한테 먼저 알려달라고 한다. 우리 쪽에서는 아는 사이인 만큼 그 말부터 의심한다.",
    "theme": "family",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "정식 서찰과 사적인 말은 따로 받는다",
        "result": "그쪽의 말을 이해할 길도 생기고 사사로운 약조는 공문서에 섞이지 않는다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "그 사람은 식사 자리만 맡긴다",
        "result": "협상의 거리는 지키지만 아는 사람이 다리 놓을 기회를 잃는다."
      }
    ]
  },
  {
    "id": "w3f-heir-asks-well-water",
    "title": "장부에 없던 첫 물",
    "scene": "{visitor}이 물려받을 집의 우물에 제일 먼저 올 사람이 누구인지부터 정하자고 한다. 마을은 지난 주인이 집에 들이지 않은 사람에게도 새벽 물을 내줬다고 기억한다.",
    "theme": "estate",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "새벽은 마을에 열어 둔다",
        "result": "우물을 가진 사람도 물을 얻으나 우물이 닳을 때 값을 누가 낼지 정해야 한다.",
        "command": "record",
        "delay": 4,
        "next": "w3f-late-drawn-water"
      },
      {
        "id": "b",
        "label": "이웃과 공동 우물을 더 판다",
        "result": "오래 갈 해결이 될 수 있지만 당장은 둘을 돌볼 품이 든다.",
        "command": "pay"
      }
    ]
  },
  {
    "id": "w3f-half-net-after-parting",
    "title": "그물의 반을 가지면",
    "scene": "{visitor}이 떨어져 살아도 쓰기로 한 그물의 반을 실제로 자르면 물고기를 잡기 어렵다. 일꾼들부터 앞으로 어느 배를 타야 할지 묻는다.",
    "theme": "estate",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "그물은 함께 쓰고 잡은 날을 기록한다",
        "result": "쓰던 배는 일하지만 둘이 같은 날 필요하면 다시 상의해야 한다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "한쪽에 온전한 그물을 주고 값을 나눈다",
        "result": "쓰던 방식은 이어지되 남은 쪽은 새 일감을 찾을 때까지 돈으로 버텨야 한다.",
        "command": "pay"
      }
    ]
  },
  {
    "id": "w3f-old-roof-step-decides",
    "title": "이엉의 시기를 아는 아이",
    "scene": "새로 들어온 가족이 {place}의 지붕은 마르기 전에 고쳐야 한다고 주장한다. {visitor}은 이 집에서 오래 산 아이만 비가 먼저 드는 자리를 안다고 말한다.",
    "theme": "estate",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "아이가 가리킨 쪽부터 고친다",
        "result": "눈에 보이는 급한 일은 해결되나 크게 보기로 한 수리는 일이 겹친다.",
        "command": "pay"
      },
      {
        "id": "b",
        "label": "두 방식의 비용만 먼저 나눠 본다",
        "result": "부담은 확실해지지만 아이의 경험은 장부에 잘 옮겨지지 않는다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w3f-threshing-apron-receipt",
    "title": "곡식 대신 건넨 앞치마",
    "scene": "{visitor}은 마을에서 공동 타작을 도운 가문에 앞치마를 줬다고 한다. 받는 집은 품삯, 건넨 집은 친족에게 준 선물이라 받아들였다.",
    "theme": "estate",
    "roles": [
      "vassal"
    ],
    "choices": [
      {
        "id": "a",
        "label": "지난 일의 품을 따로 센다",
        "result": "누가 얼마나 도왔는지 분명해지지만 서로 돕던 일에도 다음부터 값을 매기게 된다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "다음 타작 때 두 집이 품을 맞바꾼다",
        "result": "금고를 열지 않지만 받는 집은 이번에는 받아야 할 곡식을 놓친다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w3f-council-alone-in-heir",
    "title": "남아서 끼니를 든 상속인",
    "scene": "다른 식구가 모두 상속을 둘러싼 자리를 떠난 뒤 {visitor}만 남아 선대의 밥상을 치웠다. 끝까지 남은 행동을 복종의 표시로 계산하려는 이가 있다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "한 일에 고마움을 전하고 판정은 미룬다",
        "result": "돌봄은 인정하지만 다른 친족은 무엇이 결정적인지 다시 묻게 된다."
      },
      {
        "id": "b",
        "label": "그날 각자가 맡았던 일을 모두 적는다",
        "result": "남아 한 일뿐 아니라 떠나 처리한 일도 보이나 가려둔 집안 망설임이 드러난다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w3f-visitors-set-keys-down",
    "title": "마지막으로 돌아온 열쇠",
    "scene": "고인의 문을 열어 돌보던 {visitor}이 열쇠를 가져왔지만 무엇을 가져가란 약속은 없었다고 한다. 이제 집을 비워 달라는 쪽은 왜 그동안 열쇠를 돌려주지 않았는지 따진다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "열쇠를 맡은 기간과 집의 소유를 나눈다",
        "result": "돌봄의 책임과 소유를 갈라 보되 다툼을 끝낼 증거는 하나 더 필요하다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "서로 보는 자리에서 열쇠를 인계한다",
        "result": "그날 이후는 확실하지만 지난 몇 해의 출입을 따지지는 않는다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w3f-old-title-smith-bell",
    "title": "판정이 날 때까지 울리는 종",
    "scene": "{visitor}의 새 작위가 아직 확인되지 않았는데 고을의 행사를 알리는 쇠종은 다음날 울려야 한다. 누구 이름으로 울리느냐를 놓고 마을도 갈린다.",
    "theme": "succession",
    "roles": [
      "liege",
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "오늘은 고을 이름으로만 울린다",
        "result": "행사는 지키고 영주의 이름을 다투는 일은 미룬다. 새 가문은 환영받지 못한 듯 느낀다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "작위 판정이 나온 뒤 행사를 연다",
        "result": "형식은 분명해질 것이나 기다리던 장사꾼과 이웃은 하루를 잃는다."
      }
    ]
  },
  {
    "id": "w3f-every-third-well",
    "title": "세 번째 샘에서 만나는 날",
    "scene": "서로 다른 고을의 일을 맡은 {visitor}은 사흘마다 만나자는 약속을 ‘세 번째 샘을 지나오는 날’로 바꾸자고 한다. 달력을 지킨 약속이 일을 못 끝낸 사람을 꾸짖는 일이 되어 버렸다.",
    "theme": "marriage",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "늦어도 기다릴 수 있는 시간을 먼저 정한다",
        "result": "만나는 날을 지키려 무리하진 않지만 약속의 빈자리에 소문이 붙는다.",
        "command": "reconcile"
      },
      {
        "id": "b",
        "label": "둘의 사무 일정에서 하루를 비운다",
        "result": "함께 있을 날은 명확하나 고을 사람은 그날 청원하지 못한다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w3f-two-languages-apology",
    "title": "서로 다른 말로 한 사과",
    "scene": "{visitor}이 다툰 뒤 자기 말로 먼저 사과했다. 듣는 쪽의 말로 옮기니 잘못을 인정했다는 뜻보다 예법을 차렸다는 뜻이 앞섰다.",
    "theme": "marriage",
    "roles": [
      "spouse",
      "foreign"
    ],
    "choices": [
      {
        "id": "a",
        "label": "뜻을 대신 옮기지 말고 직접 물어본다",
        "result": "사과에 시간은 걸리지만 억지로 뜻을 정할 필요는 없다.",
        "command": "reconcile"
      },
      {
        "id": "b",
        "label": "두 집이 알아듣는 짧은 말부터 함께 고른다",
        "result": "뜻을 나눠 갖되 누가 중간에서 거칠게 옮겼는지는 그대로 남는다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w3f-empty-pledge-on-island",
    "title": "객지에서 지우지 않은 약조",
    "scene": "결혼으로 온 {visitor}은 바닷길이 끊겼던 여러 해의 집안 서찰을 가져왔다. 돌아갈 기회가 있어도 여기서 만든 약속은 없던 일이 되지 않는다고 말한다.",
    "theme": "marriage",
    "roles": [
      "foreign"
    ],
    "choices": [
      {
        "id": "a",
        "label": "머무를지 돌아갈지는 스스로 정하게 한다",
        "result": "국경을 건너도 약속은 남으나 양쪽 가문이 한 사람에게 결정을 요구할 수 있다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "두 고을에서 번갈아 일을 맡을 날을 찾는다",
        "result": "직접 잇는 다리는 생기나 바람과 일정에 두 집이 기대야 한다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w3f-child-remembers-reflection",
    "title": "물에 비친 문장",
    "scene": "{visitor}은 증인이 읽었다던 목패가 물에 비쳐 순서가 뒤집혔을 수 있다고 한다. 어린 친척이 같은 자리에 거의 매일 앉아 있던 까닭에 처음으로 나온 말이다.",
    "theme": "rumor",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "패를 둔 위치와 글자를 다시 확인한다",
        "result": "증언의 성실함을 깎지 않고 오류를 밝힐 수 있지만 보는 사람은 늘어난다.",
        "command": "investigate"
      },
      {
        "id": "b",
        "label": "목패 말고 그날 움직인 물건을 확인한다",
        "result": "말을 믿는 식구들의 체면은 지켜도 판정은 늦어질 수 있다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w3f-empty-promises-at-dawn",
    "title": "새벽에 미리 정돈한 방",
    "scene": "{visitor}은 방을 미리 정돈한 사람이 대화의 상대를 아는 게 아니라 저녁이면 늘 누가 와도 치울 시간을 벌 수 없었기 때문이라 전한다. 소문은 마치 방문을 예견했다는 쪽으로 흘렀다.",
    "theme": "rumor",
    "roles": [
      "court"
    ],
    "choices": [
      {
        "id": "a",
        "label": "원래 하던 일의 순서를 듣는다",
        "result": "일한 사람이 불필요한 의심은 벗지만 방을 쓰던 이들의 관습이 드러난다.",
        "command": "investigate",
        "delay": 3,
        "next": "w3f-mats-only-moving"
      },
      {
        "id": "b",
        "label": "볼일 자체만 기록하고 사용한 방은 적지 않는다",
        "result": "장부가 사생활을 보전하나 차분히 밝혀낸 증언은 약하게 남는다.",
        "command": "conceal"
      }
    ]
  },
  {
    "id": "w3f-none-shall-wait",
    "title": "기다리라고 하지 않는다",
    "scene": "{visitor}이 둘의 마음을 알고서도 길을 떠나는 쪽에게 돌아올 때까지 기다리라 하지 않겠다 한다. 서로의 처지를 도외시하고 싶지 않다는 뜻이다.",
    "theme": "affair",
    "roles": [
      "peer",
      "foreign"
    ],
    "requires": {
      "needsMarriage": true,
      "minOpinion": 23,
      "minAge": 18,
      "otherMinAge": 18
    },
    "choices": [
      {
        "id": "a",
        "label": "떠나는 날 전에 한 번만 마음을 밝힌다",
        "result": "함께할 여지는 생기지만 답이나 기한을 강요하지는 않는다.",
        "command": "beginAffair",
        "delay": 5,
        "next": "w3f-on-return-no-old-debt"
      },
      {
        "id": "b",
        "label": "각자의 약정을 지키며 오래 기다리지 않는다",
        "result": "바람을 묶지 않되 다시 마주치는 날을 지나칠 수 있다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w3f-plain-ring-crafts",
    "title": "서로 다 만든 매듭",
    "scene": "{visitor}은 집안을 대표하는 큰 예물은 받지 않겠다며, 둘이 각자 만든 작은 물건을 교환하자고 한다. 약속이 커지기 전에 서로 손으로 할 줄 아는 일이 무엇인지 알고 싶다.",
    "theme": "marriage",
    "roles": [
      "peer",
      "foreign"
    ],
    "requires": {
      "bothSingle": true,
      "minOpinion": 18,
      "minAge": 18,
      "otherMinAge": 18
    },
    "choices": [
      {
        "id": "a",
        "label": "작은 물건과 함께 혼인을 청한다",
        "result": "같이 사는 이야기를 시작하되 가문의 지참금 약정을 미리 만들지는 않는다.",
        "command": "offerMarriage"
      },
      {
        "id": "b",
        "label": "계절마다 한 번 서로의 일만 배운다",
        "result": "가까워질 기회는 생기고 약조는 아직 자유롭지만 둘을 기다리는 집은 답을 못 얻는다.",
        "command": "friendship"
      }
    ]
  },
  {
    "id": "w3f-non-upright-pledge",
    "title": "인장을 세우지 않은 서찰",
    "scene": "{visitor}의 혼인 제안에는 가문 인장이 찍혀 있지만 인장이 눕혀 있다. 가문의 말만 앞세우지 않고 내 답은 개인의 이름으로 듣고 싶다는 뜻이라고 한다.",
    "theme": "marriage",
    "roles": [
      "peer"
    ],
    "requires": {
      "bothSingle": true,
      "minOpinion": 18,
      "minAge": 18,
      "otherMinAge": 18
    },
    "choices": [
      {
        "id": "a",
        "label": "개인의 이름을 먼저 적는다",
        "result": "뜻이 맞으면 혼인의 길은 열리지만, 조건 문서는 두 가족과 다시 써야 한다.",
        "command": "offerMarriage"
      },
      {
        "id": "b",
        "label": "가문의 부담부터 공개한다",
        "result": "싸움이 날 조항을 미리 드러내지만 사적인 마음은 숨었는지 모르고 남긴다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w3f-backbone-of-snow",
    "title": "겨울에만 맡는 성씨",
    "scene": "{visitor}은 자기 가문 일을 대신 맡은 올겨울만 옛 이름으로 문서에 답하고 싶다고 한다. 받는 고을은 이름이 둘이라 혼인 자체가 취소됐다고 생각할 수 있다.",
    "theme": "marriage",
    "roles": [
      "spouse"
    ],
    "choices": [
      {
        "id": "a",
        "label": "두 이름을 함께 표시한다",
        "result": "어느 쪽이 대답했는지 확인하기 쉽지만 개인사가 행정의 표지로 남는다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "위임받은 업무만 한 이름으로 처리한다",
        "result": "문서는 간결하나 두 역할을 개별 사람으로 오해하는 이는 따로 설명해야 한다."
      }
    ]
  },
  {
    "id": "w3f-permission-to-plant-for-other",
    "title": "열매가 달릴 때의 사람",
    "scene": "{visitor}은 헤어진 사람을 위해 심은 나무가 몇 해 뒤면 쓸모를 다한다고 말한다. 나무가 있는 땅의 새 경작인은 자른 뒤에 누가 열매를 가져가려는지 알고 싶다.",
    "theme": "estate",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "지금 남은 열매만 나누고 나무는 넘긴다",
        "result": "곧 마무리되지만 살아있는 약속도 땅과 함께 달라지는 전례가 된다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "끝날 때까지 한 철씩 경작료를 낸다",
        "result": "심은 사람의 뜻은 지키나 서로 보고 싶지 않은 집도 매해 만나야 한다.",
        "command": "pay"
      }
    ]
  },
  {
    "id": "w3f-hollow-pillars-shelter",
    "title": "기둥 사이에 맡긴 잠자리",
    "scene": "{visitor}이 내준 헛간에서 살던 사람이 고향으로 돌아가며 빈자리는 다음 집주인을 위해 남겨둔다 했다. 상속인은 텅 빈 곳을 왜 돌려받았는지 화부터 낸다.",
    "theme": "estate",
    "roles": [
      "kin",
      "vassal"
    ],
    "choices": [
      {
        "id": "a",
        "label": "빈자리를 사용할 권리와 집 소유를 나눈다",
        "result": "낯선 손님도 잠들 곳을 구하나 집주인은 재산 사용을 덜 고를 수 있다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "운영할 집을 바꾸고 이곳은 돌려준다",
        "result": "소유는 명확하나 다른 곳의 짐과 식솔을 옮겨야 한다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w3f-bread-too-many-teeth",
    "title": "제일 딱딱한 떡",
    "scene": "{visitor}은 이가 아픈 식구를 위해 빻은 떡이 다른 식구의 몫까지 줄어들게 두지 말라고 당부한다. 몇 사람이 돌봄을 숨겨야 체면을 세운다고 생각한다.",
    "theme": "family",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "공동 식탁에 부드러운 몫도 마련한다",
        "result": "누가 아픈지 밝히지 않고 함께 먹을 수 있지만 준비하는 사람의 손이 늘어난다."
      },
      {
        "id": "b",
        "label": "먹을 때를 사람이 직접 고르게 한다",
        "result": "부담은 일정하나 돌봄이 필요한 사람이 먼저 부탁해야 한다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w3f-unburied-handprint",
    "title": "문턱에 남은 손자국",
    "scene": "고인의 집을 헐자는 날 {visitor}은 아이들 키를 재던 문턱만 떼어두자고 한다. 그 목재를 쓰면 다음 집의 문 하나치 비용은 아낄 수 있다.",
    "theme": "family",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "기록이 있는 부분을 떼어 보존한다",
        "result": "새집을 지어도 이야기는 남지만 쓸 만한 재목 일부를 포기한다.",
        "command": "pay"
      },
      {
        "id": "b",
        "label": "새 문에 옛 표시를 옮겨 새긴다",
        "result": "재목은 다시 쓸 수 있으나 새겨진 기록은 누구 손을 닮았는지 확실히 남지 않는다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w3f-parent-walk-pace",
    "title": "걸음보다 먼저 간 소식",
    "scene": "{visitor}은 집 어른이 아직 움직일 수 있다는데 사람들은 이미 다음 세대와만 이야기한다고 말한다. 오늘은 그 사람을 위해 기다릴지, 살아가는 데 빠른 결정부터 내릴지 묻는다.",
    "theme": "family",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "당사자가 묻는 말부터 들은 뒤 결정한다",
        "result": "어른은 얼굴을 보고 뜻을 전하나 서두르던 일은 미뤄진다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "이미 맡긴 일은 새 책임자가 처리한다",
        "result": "관리는 빠르지만 오랜 집의 마지막 부탁이 공식 자리에 닿지 않을 수 있다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w3f-eldest-translates-deaf-grandpa",
    "title": "손으로 전한 장날",
    "scene": "{visitor}이 잘 듣지 못하는 집안 어른의 몸짓을 대신 풀어주고 있다. 이번에 다른 친족은 그 몸짓이 장날이 아니라 떠난 사람을 일컫는 거래라고 알아봤다.",
    "theme": "family",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "아는 몸짓부터 가족이 함께 배운다",
        "result": "해석할 사람은 늘어나나 계속 다르게 읽을 말은 합의해야 한다.",
        "command": "reconcile"
      },
      {
        "id": "b",
        "label": "당사자가 가리키는 물건으로 먼저 확인한다",
        "result": "오늘 말을 고쳐 듣지만 다음의 말을 누가 전달할지 정해지진 않는다.",
        "command": "investigate"
      }
    ]
  },
  {
    "id": "w3f-kin-at-work-not-podium",
    "title": "먼저 들고 가야 할 망태기",
    "scene": "{visitor}은 자기 동생이 일터에서 배운 방식을 사람들 앞에서 설명하기 싫어한다며, 손을 얹어 도와줄 사람부터 찾아야 한다고 전한다.",
    "theme": "family",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "둘이 일터부터 함께 본다",
        "result": "당사자 뜻은 보전하지만 널리 알리는 기한은 늦어진다.",
        "command": "reconcile"
      },
      {
        "id": "b",
        "label": "알아본 내용을 집안의 공으로 발표한다",
        "result": "기술이 퍼지나 실제로 애쓴 사람의 이름이 가문 뒤에 가려진다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w3f-shared-argument-is-not-courtship",
    "title": "편을 들었다는 말",
    "scene": "{visitor}과 나는 심의에서 같은 주장에 섰다. 사람들이 두 사람 사이를 소문내자 상대는 그 주장의 공로가 우리의 사적인 관계로 치환되는 게 싫다고 한다.",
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
        "label": "공적인 이유를 먼저 밝혀 둔다",
        "result": "두 사람의 판단은 따로 존중받지만 사적인 감정까지 말로 부정한 것인지는 모른다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "이야기를 끊지 말고 공적인 자리만 피한다",
        "result": "멀리서도 의견을 나눌 수 있지만 더 이상 같은 자리에서 주장하기 어렵다.",
        "command": "conceal"
      }
    ]
  },
  {
    "id": "w3f-plea-needs-strangers",
    "title": "문을 열어줄 사람",
    "scene": "{visitor}은 너무 가까운 이와 공개적으로 문제를 해결하려 하면 누군가 반드시 빚을 졌다고 기록된다며, 사적인 부탁을 거절해도 사이가 남는지 묻는다.",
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
        "label": "부탁을 거절하고 소식을 전할 길은 남긴다",
        "result": "정치적 빚은 피하지만 상대는 다른 문을 찾아야 한다.",
        "command": "reconcile"
      },
      {
        "id": "b",
        "label": "지금만 공개 절차 안에서 돕는다",
        "result": "도움은 받되 다음번에는 왜 다른 사람을 같은 만큼 돕지 않는지 설명해야 한다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w3f-same-kimono-no",
    "title": "두 겹으로 둘러싼 겉옷",
    "scene": "{visitor}이 다른 곳의 사절과 비슷한 옷을 입은 것은 소재가 같은 나라에서 온 탓이라고 한다. 문제는 우리 장부에서 그 원단을 들여온 사람 이름을 찾을 수 없다는 점이다.",
    "theme": "rumor",
    "roles": [
      "foreign",
      "court"
    ],
    "choices": [
      {
        "id": "a",
        "label": "옷을 이유로 사람을 몰지 않고 물건만 조사한다",
        "result": "누가 팔았는지는 밝힐 수 있으나 사절의 본래 볼일은 당분간 묻힌다.",
        "command": "investigate"
      },
      {
        "id": "b",
        "label": "물건의 출처가 불확실하다고 적는다",
        "result": "작은 조사는 마무리되지만 세관의 기록을 믿을 근거도 약해진다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w3f-laundry-roof-signal",
    "title": "신호였다는 빨랫줄",
    "scene": "바람이 그친 날 {visitor}의 집 지붕 아래 걸린 천이 외부에 보내는 신호였다는 이야기가 돈다. 빨래가 늘어진 순서는 전날에도 같았다.",
    "theme": "rumor",
    "roles": [
      "spouse",
      "court"
    ],
    "choices": [
      {
        "id": "a",
        "label": "드나든 사람보다 빨래를 한 사람의 말을 듣는다",
        "result": "일상의 이유는 들을 수 있지만 사소한 일까지 증인에게 묻는 부담이 남는다.",
        "command": "investigate"
      },
      {
        "id": "b",
        "label": "신호였다는 말의 출처만 적는다",
        "result": "집 안 살림은 묻지 않지만 근거 없는 이름이 문서에 남을 수 있다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w3f-road-who-saw-child",
    "title": "길을 잃었다는 소식",
    "scene": "어린 친족이 사라졌다는 말에 {visitor}은 길을 따라 나갔지만 아이는 그곳을 먼저 떠난 게 아니라 지름길을 가르쳐 준 쪽이었다고 알려온다. 소식을 전한 사람은 아직 집을 뛰어다닌다.",
    "theme": "rumor",
    "roles": [
      "court"
    ],
    "choices": [
      {
        "id": "a",
        "label": "찾아다닌 사람 모두에게 바로 알린다",
        "result": "걱정은 가라앉으나 처음 말을 조심스럽게 전한 이도 이름이 오른다.",
        "command": "mediation"
      },
      {
        "id": "b",
        "label": "잘 돌아왔다는 한마디만 공지한다",
        "result": "사생활은 지키고 경황없는 말이 반복될지 모른다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w3f-only-one-gift-notice",
    "title": "한 명에게만 준 종이",
    "scene": "{visitor}이 아이들 중 한 명에게만 귀한 종이를 건넨다. 글이 제일 나은 사람에게 준 게 아니라 획이 남도록 두 손으로 잡아줄 사람이 필요한 학생에게 먼저 준 것이라 한다.",
    "theme": "education",
    "roles": [
      "court",
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "공을 주는 이유와 도움을 주는 이유를 갈라 설명한다",
        "result": "필요한 아이는 배울 수 있지만 사정을 다른 집에 알릴 범위를 정해야 한다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "다음 종이를 살 때 조금씩 모두에게 나눈다",
        "result": "보이는 공평함은 생기나 가장 필요한 아이 몫도 이전보다 줄어든다.",
        "command": "pay"
      }
    ]
  },
  {
    "id": "w3f-runaway-steed-caretaker",
    "title": "먼저 돌아온 굴레",
    "scene": "새 주인을 정하는 날 시골에 나갔던 말이 굴레만 남겨놓고 달아났다. {visitor}은 지금 같이 찾아나서는 사람이 과연 말의 새 주인이 되어야 하는지 묻는다.",
    "theme": "succession",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "찾는 품에 먼저 값을 친다",
        "result": "살아 있는 말부터 챙기고 소유 다툼은 따로 두되 비용을 써야 한다.",
        "command": "pay"
      },
      {
        "id": "b",
        "label": "돌아온 뒤 찾은 사람들의 말을 함께 듣는다",
        "result": "참여한 노력이 기록되지만 누구는 찾으러 갈 수 없는 이유까지 밝혀야 한다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w3f-anonymous-reed-letter",
    "title": "이름 없이 보탠 공",
    "scene": "이름 없는 답을 받기 시작한 뒤 {visitor}은 서로가 쓰던 표현을 일부러 배워 정답을 돕는 아이들을 발견했다. 누가 제일 먼저 맞혔는지는 오히려 알기 어려워졌다.",
    "theme": "education",
    "roles": [
      "court"
    ],
    "choices": [
      {
        "id": "a",
        "label": "이번에는 답을 고친 사람도 함께 치하한다",
        "result": "공부를 잘한 것과 사람을 도운 일을 따로 인정하지만 상은 한 사람이 받지 않는다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "다음 답에는 첫 풀이를 함께 보관한다",
        "result": "배움의 흐름은 밝아지나 아이들은 남을 고쳐주기 전에 먼저 자기 답을 보호할 수 있다.",
        "command": "record"
      }
    ]
  },
  {
    "id": "w3f-late-drawn-water",
    "title": "새벽 우물을 닫는 저녁",
    "scene": "우물을 열어 둔 뒤 {visitor}이 사람마다 퍼가는 그릇이 달라 얼마나 많은 물이 남는지 셀 수 없다고 한다. 규칙을 만들지 않으면 이를 지키던 노인이 지칠 때 문이 닫힌다.",
    "theme": "estate",
    "roles": [
      "kin"
    ],
    "choices": [
      {
        "id": "a",
        "label": "그릇만 같은 것을 마련한다",
        "result": "사람마다 물을 길을 기회는 남고 관리 방법이 쉬워진다. 다만 새 그릇을 누가 내주는지 정해야 한다.",
        "command": "pay"
      },
      {
        "id": "b",
        "label": "우물지기를 고을에서 번갈아 맡는다",
        "result": "보살핌을 나누지만 물을 처음 푸는 사람은 날마다 바뀐다.",
        "command": "mediation"
      }
    ]
  },
  {
    "id": "w3f-on-return-no-old-debt",
    "title": "돌아와서 고른 약속",
    "scene": "계절이 돌아 {visitor}이 다시 가까운 곳에 왔다. 떠나기 전 함께했던 마음이 같은지부터 묻고, 이미 다르게 살아온 시간을 외면하지 말자고 한다.",
    "theme": "affair",
    "roles": [
      "peer",
      "foreign"
    ],
    "choices": [
      {
        "id": "a",
        "label": "서로 지킬 공적 약속 아래에서 관계를 정리한다",
        "result": "지난 자리가 거짓으로 남진 않지만 더는 남몰래 만날 일은 없다.",
        "command": "endAffair"
      },
      {
        "id": "b",
        "label": "만나지 않되 서찰을 주고받을 경계를 정한다",
        "result": "서로의 삶을 존중하려 하나 소문이 끝날지는 알 수 없다.",
        "command": "conceal"
      }
    ]
  },
  {
    "id": "w3f-mats-only-moving",
    "title": "방을 먼저 바꾼 사람",
    "scene": "그날의 일을 듣던 {visitor}이 방을 찍어 정한 사람이 따로 없었고, 문턱이 젖어 모든 손님을 한 방씩 옮겼음을 확인했다. 잘못을 인정해 달라는 사람이 아니라 떠난 사람의 명예를 되돌려 달라는 가족이 찾아왔다.",
    "theme": "rumor",
    "roles": [
      "court"
    ],
    "choices": [
      {
        "id": "a",
        "label": "기록을 고쳐 소문과 사실의 구별을 남긴다",
        "result": "가족 이름은 바로잡히나 처음 그 뜻을 모르고 말을 옮긴 사람들의 진술도 함께 보존된다.",
        "command": "record"
      },
      {
        "id": "b",
        "label": "기록의 사적인 부분은 감추고 정정만 알린다",
        "result": "불필요한 이야기는 가라앉되 일부는 증거가 있어 고친 것인지 궁금해한다.",
        "command": "mediation"
      }
    ]
  }
];
