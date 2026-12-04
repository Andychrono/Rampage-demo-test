/* Current cards reflect the implemented powers; recipes remain undisclosed. */
(function(root){root.RunCardCatalog=[
  {
    "id": "super-dash",
    "name": "Super Dash",
    "description": "Aumenta em 15% por nível a distância percorrida pelo dash. A recarga continua igual.",
    "group": "Mobilidade",
    "kind": "passive",
    "image": "art/ui/super-dash-v188.svg",
    "icon": "art/ui/super-dash-v188.svg",
    "scalesWith": []
  },
  {
    "id": "marsh-bell",
    "name": "Sino do Brejo",
    "description": "A cada 3,2 s, lança notas coloridas em direções diferentes. Cada nota causa dano e empurra ao acertar. Do nível 1 ao 5, lança 2, 3, 4, 5 e 7 notas.",
    "group": "Controle",
    "kind": "power",
    "image": "art/ui/sino-do-brejo-v187.svg",
    "icon": "art/ui/sino-do-brejo-v187.svg",
    "scalesWith": ["area", "attack-speed"]
  },
  {
    "id": "venom-dash",
    "name": "Rastro Venenoso",
    "description": "O dash deixa uma trilha que envenena quem passar por ela. Cada inimigo recebe uma aplicação por dash. Níveis aumentam largura, duração e dano.",
    "group": "Mobilidade",
    "kind": "power",
    "image": "art/ui/rastro-venenoso-v187.svg",
    "icon": "art/ui/rastro-venenoso-v187.svg",
    "scalesWith": ["super-dash", "dash-recovery"]
  },
  {
    "id": "knives",
    "name": "Atirador de Facas",
    "description": "Lança rajadas de facas à frente.",
    "group": "Disparos",
    "kind": "power",
    "image": "art/run-cards-20261126/cards/knives-v53.png",
    "icon": "art/run-cards-20261126/icons/knives-v53.png",
    "scalesWith": ["quantity", "attack-speed"],
    "originalImage": "art/shared-powers-20261124/cards/knives-v1.png",
    "artAspect": 1
  },
  {
    "id": "royal-protection",
    "name": "Proteção Real",
    "description": "Espadas orbitam, avançam contra inimigos próximos e retornam antes de se desfazer.",
    "group": "Órbitas",
    "kind": "power",
    "image": "art/run-cards-20261126/cards/royal-protection-v53.png",
    "icon": "art/run-cards-20261126/icons/royal-protection-v53.png",
    "scalesWith": ["quantity", "duration"],
    "originalImage": "art/shared-powers-20261124/cards/royal-protection-v1.png",
    "artAspect": 1
  },
  {
    "id": "arcane-spark",
    "name": "Faísca Arcana",
    "description": "Dispara magia no inimigo mais próximo. O projétil segue reto após o lançamento.",
    "group": "Disparos",
    "kind": "power",
    "image": "art/run-cards-20261126/cards/arcane-spark-v53.png",
    "icon": "art/run-cards-20261126/icons/arcane-spark-v53.png",
    "scalesWith": ["area", "critical"],
    "originalImage": "art/shared-powers-20261124/cards/arcane-spark-v1.png",
    "artAspect": 1
  },
  {
    "id": "poison-spores",
    "name": "Esporos Venenosos",
    "description": "Esporos infectam inimigos com veneno.",
    "group": "Disparos",
    "kind": "power",
    "image": "art/run-cards-20261126/cards/poison-spores-v53.png",
    "icon": "art/run-cards-20261126/icons/poison-spores-v53.png",
    "scalesWith": ["duration", "quantity"],
    "originalImage": "art/shared-powers-20261124/cards/poison-spores-v1.png",
    "artAspect": 1
  },
  {
    "id": "returning-axe",
    "name": "Machado Bumerangue",
    "description": "Um machado gira em curva e retorna atravessando o campo até o lado oposto.",
    "group": "Disparos",
    "kind": "power",
    "image": "art/run-cards-20261126/cards/returning-axe-v53.png",
    "icon": "art/run-cards-20261126/icons/returning-axe-v53.png",
    "scalesWith": ["projectile-speed", "damage"],
    "originalImage": "art/shared-powers-20261124/cards/returning-axe-v1.png",
    "artAspect": 1
  },
  {
    "id": "astral-spear",
    "name": "Lança Astral",
    "description": "Uma lança astral atravessa os inimigos em linha reta.",
    "group": "Disparos",
    "kind": "power",
    "image": "art/run-cards-20261126/cards/astral-spear-v53.png",
    "icon": "art/run-cards-20261126/icons/astral-spear-v53.png",
    "scalesWith": ["projectile-speed", "damage"],
    "originalImage": "art/shared-powers-20261124/cards/astral-spear-v1.png",
    "artAspect": 1
  },
  {
    "id": "storm-call",
    "name": "Chamado da Tempestade",
    "description": "Raios descem do céu sobre inimigos aleatórios, atingindo e atordoando quem estiver perto.",
    "group": "Áreas",
    "kind": "power",
    "image": "art/run-cards-20261126/cards/storm-call-v53.png",
    "icon": "art/run-cards-20261126/icons/storm-call-v53.png",
    "scalesWith": ["attack-speed", "critical"],
    "originalImage": "art/shared-powers-20261124/cards/storm-call-v1.png",
    "artAspect": 1
  },
  {
    "id": "wandering-flames",
    "name": "Chamas Errantes",
    "description": "Chamas avançam e deixam um rastro ardente.",
    "group": "Disparos",
    "kind": "power",
    "image": "art/run-cards-20261126/cards/wandering-flames-v53.png",
    "icon": "art/run-cards-20261126/icons/wandering-flames-v53.png",
    "scalesWith": ["duration", "area"],
    "originalImage": "art/shared-powers-20261124/cards/wandering-flames-v1.png",
    "artAspect": 1
  },
  {
    "id": "frost-crystals",
    "name": "Cristais de Gelo",
    "description": "Áreas de gelo surgem em locais aleatórios, congelam brevemente e desaceleram inimigos.",
    "group": "Áreas",
    "kind": "power",
    "image": "art/run-cards-20261126/cards/frost-crystals-v53.png",
    "icon": "art/run-cards-20261126/icons/frost-crystals-v53.png",
    "scalesWith": ["area", "duration"],
    "originalImage": "art/shared-powers-20261124/cards/frost-crystals-v1.png",
    "artAspect": 1
  },
  {
    "id": "hungry-roots",
    "name": "Raízes Vorazes",
    "description": "Uma cerca de espinhos cresce ao redor, ferindo e retardando quem a atravessa.",
    "group": "Áreas",
    "kind": "power",
    "image": "art/run-cards-20261126/cards/hungry-roots-v53.png",
    "icon": "art/run-cards-20261126/icons/hungry-roots-v53.png",
    "scalesWith": ["area", "duration"],
    "originalImage": "art/shared-powers-20261124/cards/hungry-roots-v1.png",
    "artAspect": 1
  },
  {
    "id": "meteor",
    "name": "Meteoro",
    "description": "Um meteoro cai e deixa magma que fere quem permanece sobre ele.",
    "group": "Áreas",
    "kind": "power",
    "image": "art/run-cards-20261126/cards/meteor-v53.png",
    "icon": "art/run-cards-20261126/icons/meteor-v53.png",
    "scalesWith": ["area", "damage"],
    "originalImage": "art/shared-powers-20261124/cards/meteor-v1.png",
    "artAspect": 1
  },
  {
    "id": "spectral-ravens",
    "name": "Corvos Espectrais",
    "description": "Corvos fantasmagóricos fazem voos e rasantes, ferindo os inimigos que atravessam.",
    "group": "Invocações",
    "kind": "power",
    "image": "art/run-cards-20261126/cards/spectral-ravens-v53.png",
    "icon": "art/run-cards-20261126/icons/spectral-ravens-v53.png",
    "scalesWith": ["quantity", "duration"],
    "originalImage": "art/shared-powers-20261124/cards/spectral-ravens-v1.png",
    "artAspect": 1
  },
  {
    "id": "repulsion-seal",
    "name": "Pacto Infernal",
    "description": "Um pacto invoca diabinhos que rompem o chão, vagam pelo campo e queimam os inimigos.",
    "group": "Invocações",
    "kind": "power",
    "image": "art/run-cards-20261126/cards/repulsion-seal-v53.png",
    "icon": "art/run-cards-20261126/icons/repulsion-seal-v53.png",
    "scalesWith": ["quantity", "duration"],
    "originalImage": "art/shared-powers-20261124/cards/repulsion-seal-v1.png",
    "artAspect": 1
  },
  {
    "id": "arrow-rain",
    "kind": "power",
    "name": "Chuva de Flechas",
    "description": "Flechas caem em pontos espalhados pelo campo.",
    "group": "Áreas",
    "image": "art/run-cards-20261126/cards/arrow-rain-v53.png",
    "icon": "art/run-cards-20261126/icons/arrow-rain-v53.png",
    "originalImage": "art/shared-powers-20261124/cards/arrow-rain-v1.png",
    "scalesWith": ["quantity", "area"],
    "artAspect": 1
  },
  {
    "id": "damage",
    "name": "Força",
    "description": "Aumenta o dano dos poderes compatíveis.",
    "group": "Ofensiva",
    "kind": "passive",
    "image": "art/run-card-thumbnails-20261124/damage.webp",
    "icon": "art/passive-icons-20261124/icons/damage-v3-256.png",
    "scalesWith": [],
    "originalImage": "art/passive-icons-20261124/cards/damage-v3.png"
  },
  {
    "id": "attack-speed",
    "name": "Ritmo",
    "description": "Acelera a ativação dos poderes compatíveis.",
    "group": "Ofensiva",
    "kind": "passive",
    "image": "art/run-card-thumbnails-20261124/attack-speed.webp",
    "icon": "art/passive-icons-20261124/icons/attack-speed-v3-256.png",
    "scalesWith": [],
    "originalImage": "art/passive-icons-20261124/cards/attack-speed-v3.png"
  },
  {
    "id": "area",
    "name": "Amplitude",
    "description": "Amplia o tamanho e a área dos efeitos.",
    "group": "Ofensiva",
    "kind": "passive",
    "image": "art/run-card-thumbnails-20261124/area.webp",
    "icon": "art/passive-icons-20261124/icons/area-v3-256.png",
    "scalesWith": [],
    "originalImage": "art/passive-icons-20261124/cards/area-v3.png"
  },
  {
    "id": "quantity",
    "name": "Multiplicação",
    "description": "Adiciona uma unidade por nível aos poderes compatíveis. Tem dois níveis e pode até dobrar a quantidade original.",
    "group": "Ofensiva",
    "kind": "passive",
    "image": "art/run-card-thumbnails-20261124/quantity.webp",
    "icon": "art/passive-icons-20261124/icons/quantity-v3-256.png",
    "scalesWith": [],
    "originalImage": "art/passive-icons-20261124/cards/quantity-v3.png"
  },
  {
    "id": "duration",
    "name": "Persistência",
    "description": "Prolonga a duração dos seus efeitos.",
    "group": "Ofensiva",
    "kind": "passive",
    "image": "art/run-card-thumbnails-20261124/duration.webp",
    "icon": "art/passive-icons-20261124/icons/duration-v3-256.png",
    "scalesWith": [],
    "originalImage": "art/passive-icons-20261124/cards/duration-v3.png"
  },
  {
    "id": "projectile-speed",
    "name": "Projétil Veloz",
    "description": "Seus projéteis viajam mais rápido.",
    "group": "Ofensiva",
    "kind": "passive",
    "image": "art/run-card-thumbnails-20261124/projectile-speed.webp",
    "icon": "art/passive-icons-20261124/icons/projectile-speed-v3-256.png",
    "scalesWith": [],
    "originalImage": "art/passive-icons-20261124/cards/projectile-speed-v3.png"
  },
  {
    "id": "critical",
    "name": "Precisão",
    "description": "Aumenta a chance de acertos críticos.",
    "group": "Ofensiva",
    "kind": "passive",
    "image": "art/run-card-thumbnails-20261124/critical.webp",
    "icon": "art/passive-icons-20261124/icons/critical-v3-256.png",
    "scalesWith": [],
    "originalImage": "art/passive-icons-20261124/cards/critical-v3.png"
  },
  {
    "id": "movement",
    "name": "Passo Veloz",
    "description": "Aumenta a velocidade de movimento.",
    "group": "Mobilidade",
    "kind": "passive",
    "image": "art/run-card-thumbnails-20261124/movement.webp",
    "icon": "art/passive-icons-20261124/icons/movement-v3-256.png",
    "scalesWith": [],
    "originalImage": "art/passive-icons-20261124/cards/movement-v3.png"
  },
  {
    "id": "pickup-range",
    "name": "Atração",
    "description": "Puxa gemas de XP de mais longe e mais rápido. Cada nível aumenta o alcance da coleta em 36.",
    "group": "Utilidade",
    "kind": "passive",
    "image": "art/run-cards-20261126/cards/pickup-range-v53.png",
    "icon": "art/run-cards-20261126/icons/pickup-range-v53.png",
    "scalesWith": [
      "pickup-range"
    ],
    "originalImage": "art/passive-icons-20261124/cards/stamina-capacity-v3.png",
    "artAspect": 1
  },
  {
    "id": "dash-recovery",
    "name": "Fôlego Renovado",
    "description": "Reduz a recarga do dash em 12% por nível, até o mínimo de 4 s.",
    "group": "Utilidade",
    "kind": "passive",
    "image": "art/run-cards-20261126/cards/dash-recovery-v53.png",
    "icon": "art/run-cards-20261126/icons/dash-recovery-v53.png",
    "scalesWith": [
      "dash-recovery"
    ],
    "originalImage": "art/passive-icons-20261124/cards/stamina-recovery-v3.png",
    "artAspect": 1
  },
  {
    "id": "attack-recovery",
    "name": "Prontidão",
    "description": "Reduz a espera entre ataques básicos compatíveis.",
    "group": "Utilidade",
    "kind": "passive",
    "image": "art/run-cards-20261126/cards/attack-recovery-v53.png",
    "icon": "art/run-cards-20261126/icons/attack-recovery-v53.png",
    "scalesWith": [
      "attack-recovery"
    ],
    "originalImage": "art/passive-icons-20261124/cards/stamina-efficiency-v3.png",
    "artAspect": 1
  },
  {
    "id": "health",
    "name": "Vitalidade",
    "description": "Aumenta a vida máxima.",
    "group": "Defensiva",
    "kind": "passive",
    "image": "art/run-card-thumbnails-20261124/health.webp",
    "icon": "art/passive-icons-20261124/icons/health-v3-256.png",
    "scalesWith": [],
    "originalImage": "art/passive-icons-20261124/cards/health-v3.png"
  },
  {
    "id": "defense",
    "name": "Couraça",
    "description": "Reduz o dano recebido.",
    "group": "Defensiva",
    "kind": "passive",
    "image": "art/run-card-thumbnails-20261124/defense.webp",
    "icon": "art/passive-icons-20261124/icons/defense-v3-256.png",
    "scalesWith": [],
    "originalImage": "art/passive-icons-20261124/cards/defense-v3.png"
  },
  {
    "id": "lifesteal",
    "name": "Roubo de Vida",
    "description": "Recupera 1% do dano efetivo por nível, com limite de 1,1 a 2,5 PV por segundo. O veneno aplicado pelo Druid também cura, com metade da eficácia.",
    "group": "Defensiva",
    "kind": "passive",
    "image": "art/ui/roubo-de-vida-v218.webp",
    "icon": "art/ui/roubo-de-vida-v218.webp"
  },
  {
    "id": "health-recovery",
    "name": "Regeneração",
    "description": "Recupera vida ao longo do tempo.",
    "group": "Defensiva",
    "kind": "passive",
    "image": "art/run-card-thumbnails-20261124/health-recovery.webp",
    "icon": "art/passive-icons-20261124/icons/health-recovery-v3-256.png",
    "scalesWith": [],
    "originalImage": "art/passive-icons-20261124/cards/health-recovery-v3.png"
  }
];})(typeof window!=="undefined"?window:globalThis);
