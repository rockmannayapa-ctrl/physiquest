// ==================== GOD OF KNOWLEDGE — MASTER KNOWLEDGE REGISTRY ====================
window.GOK_DATA = (() => {
  const chapters = [
    ...(window.GOK_M4 || []),
    ...(window.GOK_M5 || []),
    ...(window.GOK_M6 || [])
  ];

  // Auto-aggregate glossary terms from all 18 chapters + core physics dictionary
  const glossary = [];
  chapters.forEach(ch => {
    (ch.terms || []).forEach(tm => {
      glossary.push({
        word: tm.word,
        def: tm.def,
        chapterId: ch.id,
        chapterTitle: ch.title,
        grade: ch.grade,
        icon: ch.icon
      });
    });
  });

  // Fundamental SI Physical Constants (สสวท. & A-Level)
  const constants = [
    { sym: 'g', name: 'ความเร่งโน้มถ่วงผิวโลก', val: '9.81 m/s² (นิยมใช้ 10)', cat: 'กลศาสตร์' },
    { sym: 'G', name: 'ค่าคงตัวโน้มถ่วงสากล', val: '6.67 × 10⁻¹¹ N·m²/kg²', cat: 'กลศาสตร์' },
    { sym: 'c', name: 'อัตราเร็วแสงในสุญญากาศ', val: '3.00 × 10⁸ m/s', cat: 'คลื่นและแสง' },
    { sym: 'vเสียง', name: 'อัตราเร็วเสียงในอากาศ (20°C)', val: '≈ 343 m/s (0°C = 331)', cat: 'เสียง' },
    { sym: 'I₀', name: 'ความเข้มเสียงต่ำสุดที่ได้ยิน', val: '1.0 × 10⁻¹² W/m²', cat: 'เสียง' },
    { sym: 'k', name: 'ค่าคงตัวคูลอมบ์ (1/4πε₀)', val: '9.0 × 10⁹ N·m²/C²', cat: 'ไฟฟ้า' },
    { sym: 'e', name: 'ประจุของอิเล็กตรอน/โปรตอน', val: '1.60 × 10⁻¹⁹ C', cat: 'ไฟฟ้า & อะตอม' },
    { sym: 'R', name: 'ค่าคงตัวแก๊สอุดมคติ', val: '8.31 J/(mol·K) หรือ 0.0821 L·atm/(mol·K)', cat: 'ความร้อน' },
    { sym: 'kB', name: 'ค่าคงตัวโบลต์ซมันน์', val: '1.38 × 10⁻²³ J/K', cat: 'ความร้อน' },
    { sym: 'N_A', name: 'เลขอาโวกาโดร', val: '6.02 × 10²³ mol⁻¹', cat: 'ความร้อน' },
    { sym: 'h', name: 'ค่าคงตัวของพลังค์', val: '6.63 × 10⁻³⁴ J·s', cat: 'อะตอม' },
    { sym: '1 u', name: 'หน่วยมวลอะตอมเทียบพลังงาน', val: '1.66 × 10⁻²⁷ kg ≈ 931.5 MeV', cat: 'นิวเคลียร์' }
  ];

  // SI Prefixes Table
  const prefixes = [
    { sym: 'T', name: 'เทระ (Tera)', pow: '10¹²' },
    { sym: 'G', name: 'จิกะ (Giga)', pow: '10⁹' },
    { sym: 'M', name: 'เมกะ (Mega)', pow: '10⁶' },
    { sym: 'k', name: 'กิโล (Kilo)', pow: '10³' },
    { sym: 'c', name: 'เซนติ (Centi)', pow: '10⁻²' },
    { sym: 'm', name: 'มิลลิ (Milli)', pow: '10⁻³' },
    { sym: 'μ', name: 'ไมโคร (Micro)', pow: '10⁻⁶' },
    { sym: 'n', name: 'นาโน (Nano)', pow: '10⁻⁹' },
    { sym: 'p', name: 'พิโก (Pico)', pow: '10⁻¹²' },
    { sym: 'f', name: 'เฟมโต (Femto)', pow: '10⁻¹⁵' }
  ];

  const badges = [
    { id: 'first_sim', icon: '🧪', title: 'นักทดลองหน้าใหม่', desc: 'ผ่านภารกิจจำลองครั้งแรก' },
    { id: 'chal_10', icon: '🔬', title: 'มือโปรห้องแล็บ', desc: 'ผ่านภารกิจจำลองสะสม 10 ข้อ' },
    { id: 'chal_25', icon: '🚀', title: 'นักวิทยาศาสตร์ตัวจริง', desc: 'ผ่านภารกิจจำลองสะสม 25 ข้อ' },
    { id: 'reader_5', icon: '📘', title: 'ปราชญ์แห่งทฤษฎี', desc: 'อ่านเข้าใจทฤษฎีครบ 5 บท' },
    { id: 'master_ch', icon: '🌟', title: 'พิชิตบทสมบูรณ์', desc: 'เก็บครบ 3 ดาวในบทใดบทหนึ่ง' },
    { id: 'explorer_all', icon: '👑', title: 'God of Knowledge', desc: 'สำรวจห้องแล็บครบทั้ง 18 บท' }
  ];

  return { chapters, glossary, constants, prefixes, badges };
})();
