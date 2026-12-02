// Shop screen: four gear categories with tiered upgrades plus a Sell tab for
// the catch bag. Renders from data; all transactions go through economy.js.

import { S, events } from "../state/gameState.js";
import { EQUIPMENT } from "../data/equipmentData.js";
import { FISH_BY_ID, RARITIES } from "../data/fishData.js";
import * as economy from "../economy/economy.js";
import { audio } from "../audio/audioManager.js";
import { formatMoney, formatLength, formatWeight } from "../utils/utils.js";
import { fishSVG } from "./fishSvg.js";

const $ = (id) => document.getElementById(id);

export class ShopUI {
  constructor(onClose) {
    this.onClose = onClose;
    this.screen = $("screen-shop");
    this.tabsEl = $("shop-tabs");
    this.contentEl = $("shop-content");
    this.moneyEl = $("shop-money");
    this.tab = "rods";
    $("shop-close").addEventListener("click", () => {
      audio.play("click");
      this.onClose();
    });
    events.on("money", () => {
      if (!this.screen.classList.contains("hidden")) this.render();
    });
  }

  open(tab = "rods") {
    this.tab = tab;
    this.screen.classList.remove("hidden");
    this.render();
  }

  close() {
    this.screen.classList.add("hidden");
  }

  render() {
    this.moneyEl.textContent = formatMoney(S.profile.money);
    this.renderTabs();
    if (this.tab === "sell") this.renderSell();
    else this.renderEquipment(this.tab);
  }

  renderTabs() {
    this.tabsEl.innerHTML = "";
    const tabs = [{ key: "rods", label: "Cần" }, { key: "lines", label: "Dây" }, { key: "hooks", label: "Lưỡi" }, { key: "floats", label: "Phao" }, { key: "baits", label: "Mồi" }, { key: "sell", label: `Giỏ cá (${S.inventory.length})` }];
    for (const t of tabs) {
      const btn = document.createElement("button");
      btn.className = `tab-btn${this.tab === t.key ? " active" : ""}`;
      btn.textContent = t.label;
      btn.addEventListener("click", () => {
        audio.play("click");
        this.tab = t.key;
        this.render();
      });
      this.tabsEl.appendChild(btn);
    }
  }

  renderEquipment(category) {
    this.contentEl.innerHTML = "";
    const items = EQUIPMENT[category] ?? [];
    const equipped = economy.getEquipmentEquipped();
    const slot = { rods: "rod", lines: "line", hooks: "hook", floats: "float", baits: "bait" }[category];

    items.forEach((item) => {
      const isBait = category === "baits";
      const owned = isBait
        ? (S.equipment.baitStock[item.id] ?? 0) > 0
        : S.equipment.owned[category].includes(item.id);
      const isEquipped = equipped[slot]?.id === item.id;
      const stock = isBait ? (S.equipment.baitStock[item.id] ?? 0) : null;
      const row = document.createElement("div");
      row.className = `shop-item${isEquipped ? " equipped" : ""}`;

      let stats = "";
      if (category === "rods") stats = `Sức kéo ×${item.power.toFixed(2)} · Độ dẻo ×${item.flex.toFixed(2)} · Ném ×${item.castMult.toFixed(2)}`;
      if (category === "lines") stats = `Chịu lực ×${item.strength.toFixed(2)}`;
      if (category === "hooks") stats = `Giữ cá ×${item.hold.toFixed(2)} · Sức móc ×${item.hookPower.toFixed(2)}`;
      if (category === "floats") stats = `Nhạy ×${item.sensitivity.toFixed(2)} · Độ sâu ${item.depth.toFixed(1)}m`;
      if (isBait) stats = `Độ hấp dẫn ×${item.attraction.toFixed(2)} · Còn ${stock}`;

      row.innerHTML = `
        <div class="shop-item-info">
          <div class="shop-item-name">${item.name} <span class="tier-badge">${isBait ? "MỒI" : `BẬC ${item.tier}`}</span></div>
          <div class="shop-item-stats">${stats}</div>
        </div>
        <div class="shop-item-action"></div>
      `;
      const action = row.querySelector(".shop-item-action");

      if (isEquipped) {
        action.innerHTML = '<span class="equipped-tag">Đang dùng</span>';
      } else if (owned) {
        const btn = document.createElement("button");
        btn.className = "btn";
        btn.textContent = "Trang bị";
        btn.addEventListener("click", () => {
          audio.play("click");
          economy.equipEquipment(slot, item.id);
          this.render();
        });
        action.appendChild(btn);
      }

      if (isBait) {
        const buy = document.createElement("button");
        buy.className = "btn btn-buy";
        buy.textContent = item.price === 0 ? "Mồi miễn phí" : `Mua 10 · ${formatMoney(item.price * 10)}`;
        buy.disabled = item.price === 0 || S.profile.money < item.price * 10;
        if (item.price > 0) {
          buy.addEventListener("click", () => {
            const result = economy.buyBait(item.id, 10);
            if (result.ok) {
              audio.play("buy");
              events.emit("toast", { msg: `Đã mua 10 ${item.name}`, kind: "success" });
            } else {
              audio.play("error");
              events.emit("toast", { msg: result.reason, kind: "warn" });
            }
            this.render();
          });
          action.appendChild(buy);
        }
      } else if (!owned) {
        const buy = document.createElement("button");
        buy.className = "btn btn-buy";
        buy.textContent = `Mua ${formatMoney(item.price)}`;
        buy.disabled = S.profile.money < item.price;
        buy.addEventListener("click", () => {
          const result = economy.buyEquipment(category, item.id);
          if (result.ok) {
            audio.play("buy");
            events.emit("toast", { msg: `${item.name} đã được mua và trang bị`, kind: "success" });
          } else {
            audio.play("error");
            events.emit("toast", { msg: result.reason, kind: "warn" });
          }
          this.render();
        });
        action.appendChild(buy);
      }
      this.contentEl.appendChild(row);
    });
  }

  renderSell() {
    this.contentEl.innerHTML = "";
    if (S.inventory.length === 0) {
      this.contentEl.innerHTML = `<div class="shop-empty">Giỏ cá đang trống.<br/>Ra hồ câu vài con đi bro.</div>`;
      return;
    }

    S.inventory.forEach((fish, idx) => {
      const sp = FISH_BY_ID[fish.speciesId];
      const rarity = RARITIES[sp.rarity];
      const row = document.createElement("div");
      row.className = "sell-row";
      row.innerHTML = `
        <div class="fish-mini">${fishSVG(sp.look)}</div>
        <span class="sell-name" style="color:${rarity.color}">${sp.name}</span>
        <span class="sell-meta">${formatLength(fish.sizeCm)} · ${formatWeight(fish.weightKg)}</span>
        <span class="sell-value">${formatMoney(fish.value)}</span>
      `;
      const btn = document.createElement("button");
      btn.className = "btn";
      btn.textContent = "Bán";
      btn.addEventListener("click", () => {
        audio.play("sell");
        economy.sellFishAt(idx);
        this.render();
      });
      row.appendChild(btn);
      this.contentEl.appendChild(row);
    });

    const footer = document.createElement("div");
    footer.className = "sell-footer";
    footer.innerHTML = `<span class="sell-total">Tổng: <span style="color:var(--gold)">${formatMoney(economy.inventoryValue())}</span></span>`;
    const sellAllBtn = document.createElement("button");
    sellAllBtn.className = "btn btn-buy";
    sellAllBtn.textContent = "Bán tất cả";
    sellAllBtn.addEventListener("click", () => {
      const total = economy.sellAll();
      audio.play("sell");
      events.emit("toast", { msg: `Đã bán toàn bộ cá được ${formatMoney(total)}`, kind: "success" });
      this.render();
    });
    footer.appendChild(sellAllBtn);
    this.contentEl.appendChild(footer);
  }
}
