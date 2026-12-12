/* Current cards reflect the implemented powers; recipes remain undisclosed. */
(function(root){root.RunCardCatalog=[
  {
    "id": "spectral-wolf",
    "name": "Lobo Fantasma",
    "description": "Invoca um lobo que corre na direção de um inimigo e fere quem estiver no caminho. No nível máximo, dois lobos atacam por ângulos diferentes.",
    "group": "Invocações",
    "kind": "power",
    "image": "art/ui/spectral-wolf-v248/card.webp",
    "icon": "art/ui/spectral-wolf-v248/icon.webp",
    "scalesWith": ["damage", "area", "attack-speed"]
  },
  {
    "id": "return-seed",
    "name": "Renascimento",
    "description": "Ao sofrer dano fatal, volte com 15 a 50 de vida, conforme o nível. Pode acontecer uma vez por expedição.",
    "group": "Defensiva",
    "kind": "passive",
    "image": "art/ui/run-cards-v243/return-seed.webp",
    "icon": "art/ui/run-cards-v243/return-seed-icon.webp",
    "scalesWith": []
  },
  {
    "id": "amber-seal",
    "name": "Selo de Âmbar",
    "description": "Deixa uma armadilha aos seus pés. Quando um inimigo se aproxima, ela causa dano e atordoa ao redor. Inimigos invulneráveis recebem apenas o atordoamento.",
    "group": "Controle",
    "kind": "power",
    "image": "art/ui/run-cards-v243/amber-seal.webp",
    "icon": "art/ui/run-cards-v243/amber-seal-icon.webp",
    "scalesWith": [
      "damage",
      "area",
      "duration",
      "attack-speed"
    ]
  }, 
  {
    "id": "super-dash",
    "name": "Dash Longo",
    "description": "Seu dash percorre 15% a mais de distância por nível.",
    "group": "Mobilidade",
    "kind": "passive",
    "image": "art/ui/run-cards-v243/super-dash.webp",
    "icon": "art/ui/run-cards-v243/super-dash-icon.webp",
    "scalesWith": []
  },
  {
    "id": "marsh-bell",
    "name": "Sino Ressonante",
    "description": "Dispara notas que causam dano e empurram inimigos. Os acertos tocam notas em sequência. No nível máximo, o sino lança mais notas e toca uma melodia.",
    "group": "Controle",
    "kind": "power",
    "image": "art/ui/run-cards-v243/marsh-bell.webp",
    "icon": "art/ui/run-cards-v243/marsh-bell-icon.webp",
    "scalesWith": ["area", "attack-speed", "quantity"]
  },
  {
    "id": "venom-dash",
    "name": "Dash Venenoso",
    "description": "Cada dash deixa um rastro que envenena os inimigos que o atravessam.",
    "group": "Mobilidade",
    "kind": "power",
    "image": "art/ui/run-cards-v243/venom-dash.webp",
    "icon": "art/ui/run-cards-v243/venom-dash-icon.webp",
    "scalesWith": ["super-dash", "dash-recovery"]
  },
  {
    "id": "knives",
    "name": "Rajada de Facas",
    "description": "Arremessa facas em rajadas à sua frente.",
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
    "name": "Espadas Guardiãs",
    "description": "Invoca espadas que giram ao seu redor, avançam contra inimigos próximos e voltam.",
    "group": "Órbitas",
    "kind": "power",
    "image": "art/run-cards-20261126/cards/royal-protection-v53.png",
    "icon": "art/run-cards-20261126/icons/royal-protection-v53.png",
    "scalesWith": ["quantity", "duration",
      "attack-speed"],
    "originalImage": "art/shared-powers-20261124/cards/royal-protection-v1.png",
    "artAspect": 1
  },
  {
    "id": "arcane-spark",
    "name": "Disparo Arcano",
    "description": "Lança um projétil em linha reta na direção de um inimigo próximo.",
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
    "name": "Esporos Tóxicos",
    "description": "Lança esporos que causam dano de veneno ao longo do tempo.",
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
    "name": "Machado de Retorno",
    "description": "Arremessa um machado em curva. Ele fere na ida e atravessa o campo na volta.",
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
    "name": "Lança Perfurante",
    "description": "Dispara uma lança que fere vários inimigos em linha reta.",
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
    "name": "Queda de Raios",
    "description": "Distribui os raios entre alvos visíveis e atordoa quem for atingido. Os raios que sobrarem caem no chão como efeito visual.",
    "group": "Áreas",
    "kind": "power",
    "image": "art/run-cards-20261126/cards/storm-call-v53.png",
    "icon": "art/run-cards-20261126/icons/storm-call-v53.png",
    "scalesWith": ["attack-speed", "critical", "quantity"],
    "originalImage": "art/shared-powers-20261124/cards/storm-call-v1.png",
    "artAspect": 1
  },
  {
    "id": "wandering-flames",
    "name": "Chamas Errantes",
    "description": "Dispara bolas de fogo que atravessam inimigos em linha reta. Níveis mais altos aumentam o tamanho e a quantidade de bolas.",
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
    "name": "Campo de Gelo",
    "description": "Cria áreas de gelo que causam dano, congelam brevemente e desaceleram os inimigos.",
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
    "description": "Raízes espinhosas avançam para frente e para trás, mergulhando e voltando à superfície. Ferem e prendem os inimigos. A cada nível, nasce mais uma ramificação.",
    "group": "Áreas",
    "kind": "power",
    "image": "art/run-cards-20261126/cards/hungry-roots-v53.png",
    "icon": "art/run-cards-20261126/icons/hungry-roots-v53.png",
    "scalesWith": ["area", "duration", "quantity"],
    "originalImage": "art/shared-powers-20261124/cards/hungry-roots-v1.png",
    "artAspect": 1
  },
  {
    "id": "meteor",
    "name": "Meteoro",
    "description": "Derruba um meteoro. O impacto causa dano e deixa magma que continua ferindo quem pisar nele.",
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
    "name": "Corvos Fantasmas",
    "description": "Invoca corvos que atacam em rasantes e ferem os inimigos no caminho.",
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
    "name": "Invocação Infernal",
    "description": "Invoca diabinhos que correm pelo campo e queimam inimigos.",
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
    "description": "Distribui as flechas entre alvos visíveis. As flechas que sobrarem caem no chão como efeito visual.",
    "group": "Áreas",
    "image": "art/run-cards-20261126/cards/arrow-rain-v53.png",
    "icon": "art/run-cards-20261126/icons/arrow-rain-v53.png",
    "originalImage": "art/shared-powers-20261124/cards/arrow-rain-v1.png",
    "scalesWith": ["quantity", "area"],
    "artAspect": 1
  },
  {
    "id": "damage",
    "name": "Dano de Poder",
    "description": "Aumenta em 15% por nível o dano dos poderes compatíveis.",
    "group": "Ofensiva",
    "kind": "passive",
    "image": "art/run-card-thumbnails-20261124/damage.webp",
    "icon": "art/passive-icons-20261124/icons/damage-v3-256.png",
    "scalesWith": [],
    "originalImage": "art/passive-icons-20261124/cards/damage-v3.png"
  },
  {
    "id": "attack-speed",
    "name": "Cadência dos Poderes",
    "description": "Faz poderes compatíveis ativarem 12% mais vezes por nível.",
    "group": "Ofensiva",
    "kind": "passive",
    "image": "art/run-card-thumbnails-20261124/attack-speed.webp",
    "icon": "art/passive-icons-20261124/icons/attack-speed-v3-256.png",
    "scalesWith": [],
    "originalImage": "art/passive-icons-20261124/cards/attack-speed-v3.png"
  },
  {
    "id": "area",
    "name": "Área Ampliada",
    "description": "Aumenta em 40% por nível a área dos poderes compatíveis.",
    "group": "Ofensiva",
    "kind": "passive",
    "image": "art/run-card-thumbnails-20261124/area.webp",
    "icon": "art/passive-icons-20261124/icons/area-v3-256.png",
    "scalesWith": [],
    "originalImage": "art/passive-icons-20261124/cards/area-v3.png"
  },
  {
    "id": "quantity",
    "name": "Quantidade Extra",
    "description": "Acrescenta um projétil, invocação ou outro efeito por nível aos poderes compatíveis. Tem dois níveis.",
    "group": "Ofensiva",
    "kind": "passive",
    "image": "art/run-card-thumbnails-20261124/quantity.webp",
    "icon": "art/passive-icons-20261124/icons/quantity-v3-256.png",
    "scalesWith": [],
    "originalImage": "art/passive-icons-20261124/cards/quantity-v3.png"
  },
  {
    "id": "duration",
    "name": "Efeito Duradouro",
    "description": "Faz os efeitos compatíveis durarem 20% a mais por nível.",
    "group": "Ofensiva",
    "kind": "passive",
    "image": "art/run-card-thumbnails-20261124/duration.webp",
    "icon": "art/passive-icons-20261124/icons/duration-v3-256.png",
    "scalesWith": [],
    "originalImage": "art/passive-icons-20261124/cards/duration-v3.png"
  },
  {
    "id": "projectile-speed",
    "name": "Projéteis Rápidos",
    "description": "Aumenta em 18% por nível a velocidade dos projéteis compatíveis.",
    "group": "Ofensiva",
    "kind": "passive",
    "image": "art/run-card-thumbnails-20261124/projectile-speed.webp",
    "icon": "art/passive-icons-20261124/icons/projectile-speed-v3-256.png",
    "scalesWith": [],
    "originalImage": "art/passive-icons-20261124/cards/projectile-speed-v3.png"
  },
  {
    "id": "critical",
    "name": "Chance Crítica",
    "description": "Por nível, ganhe 6 pontos percentuais de crítico nos acertos diretos dos poderes e 3 no ataque básico. Críticos dão 75% a mais de dano.",
    "group": "Ofensiva",
    "kind": "passive",
    "image": "art/run-card-thumbnails-20261124/critical.webp",
    "icon": "art/passive-icons-20261124/icons/critical-v3-256.png",
    "scalesWith": [],
    "originalImage": "art/passive-icons-20261124/cards/critical-v3.png"
  },
  {
    "id": "movement",
    "name": "Passos Ágeis",
    "description": "Aumenta em 5% por nível a velocidade ao caminhar e correr.",
    "group": "Mobilidade",
    "kind": "passive",
    "image": "art/run-card-thumbnails-20261124/movement.webp",
    "icon": "art/passive-icons-20261124/icons/movement-v3-256.png",
    "scalesWith": [],
    "originalImage": "art/passive-icons-20261124/cards/movement-v3.png"
  },
  {
    "id": "pickup-range",
    "name": "Coleta de XP",
    "description": "Atrai gemas de XP de mais longe e acelera a coleta.",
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
    "name": "Recarga do Dash",
    "description": "Seu dash fica disponível mais cedo a cada nível.",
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
    "name": "Ataque Rápido",
    "description": "Diminui o tempo entre ataques básicos a cada nível.",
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
    "name": "Vida Máxima",
    "description": "Aumenta em 20 pontos por nível a sua vida máxima.",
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
    "description": "Reduz o dano que você recebe. Subir de nível aumenta a proteção.",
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
    "description": "Recupera vida com parte do dano que você causa, até um limite por segundo. O veneno do Druid cura com metade da força.",
    "group": "Defensiva",
    "kind": "passive",
    "image": "art/ui/roubo-de-vida-v218.webp",
    "icon": "art/ui/roubo-de-vida-v218.webp"
  },
  {
    "id": "health-recovery",
    "name": "Regeneração",
    "description": "Recupera 0,45 de vida por segundo a cada nível.",
    "group": "Defensiva",
    "kind": "passive",
    "image": "art/run-card-thumbnails-20261124/health-recovery.webp",
    "icon": "art/passive-icons-20261124/icons/health-recovery-v3-256.png",
    "scalesWith": [],
    "originalImage": "art/passive-icons-20261124/cards/health-recovery-v3.png"
  }
];})(typeof window!=="undefined"?window:globalThis);
