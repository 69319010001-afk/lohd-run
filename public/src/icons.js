// src/icons.js
// ตัวช่วยอ้างอิงไอคอน SVG จาก sprite ที่ฝังไว้ใน <svg id="iconSprite"> ใน index.html
// ไม่มี emoji ในโปรเจกต์นี้ — ทุกจุดที่เคยใช้ emoji ให้เรียก icon(name) แทน

/**
 * คืน markup ของ <svg><use> ที่อ้างอิง <symbol id="icon-{name}"> ใน sprite
 * @param {string} name ชื่อไอคอน (ตรงกับ id ของ symbol โดยไม่ต้องใส่ "icon-")
 * @param {string} [className] class เพิ่มเติม (เช่น "icon-lg")
 */
export function icon(name, className = "") {
  return `<svg class="icon ${className}" aria-hidden="true" focusable="false"><use href="#icon-${name}"></use></svg>`;
}

/** สร้าง element <svg> จริง (ใช้เวลาต้อง append เป็น DOM node แทน innerHTML) */
export function iconEl(name, className = "") {
  const wrapper = document.createElement("span");
  wrapper.innerHTML = icon(name, className);
  return wrapper.firstElementChild;
}
