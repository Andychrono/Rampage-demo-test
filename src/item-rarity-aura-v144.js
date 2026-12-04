/* Presentation only: never infer rarity from merchant grade or change item stats. */
(function(root){'use strict';
function attributes(item){const r=root.ItemRarity142.get(typeof item==='string'?item:item?.rarity);const color=r.color.match(/[a-f\d]{2}/gi).map(v=>parseInt(v,16)).join(',');return ' data-rarity="'+r.id+'" style="--item-rarity:'+r.color+';--rarity-rgb:'+color+'"';}
root.ItemRarityAura144={attributes};
})(window);
