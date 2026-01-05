// ========================
// Dating & Mood Tags
// ========================

export interface TagItem {
  id: string;
  label: string;
  emoji?: string;
  value: string; // Search keyword sent to AI
  description?: string; // Optional tagline
}

export interface TagCategory {
  id: string;
  title: string;
  subtitle?: string;
  data: TagItem[];
  singleSelect?: boolean; // If true, radio behavior. If false, checkbox behavior.
}

// Legacy SCENARIOS (Keep for backward compatibility until fully migrated)
export const SCENARIOS = [
  { id: "1", emoji: "💔", title: "Đang thất tình", description: "Cần món gì đó an ủi tâm hồn" },
  { id: "2", emoji: "💸", title: "Mới lãnh lương", description: "Tự thưởng bản thân, không lo về giá" },
  { id: "3", emoji: "🏃", title: "Muốn đi trốn", description: "Tìm góc quán yên bình, ít người" },
  { id: "4", emoji: "🌹", title: "Hẹn hò lãng mạn", description: "Không gian chill, đồ ăn tinh tế" },
  { id: "5", emoji: "🥴", title: "Giải rượu gấp", description: "Món nước nóng hổi cho tỉnh táo" },
  { id: "6", emoji: "🥗", title: "Eat Clean", description: "Healthy balance, không dầu mỡ" },
  { id: "7", emoji: "🍺", title: "Nhậu tới bến", description: "Bia bọt, mồi ngon, vui là chính" },
  { id: "8", emoji: "🥘", title: "Cơm nhà ấm cúng", description: "Tìm hương vị gia đình, truyền thống" },
  { id: "9", emoji: "🍰", title: "Sống ảo Coffee", description: "View đẹp lung linh, check-in mỏi tay" },
  { id: "10", emoji: "🍥", title: "Ăn vặt đường phố", description: "Thiên đường quà vặt, rẻ mà ngon" },
];

export const DATING_CATEGORIES: TagCategory[] = [
  {
    id: 'type',
    title: '🎯 Mục đích',
    subtitle: 'Hôm nay làm gì nè?',
    singleSelect: false,
    data: [
      { id: 'eat', label: 'Đi ăn', emoji: '🍝', value: 'Kiếm quán ăn ngon, ăn tối, ăn trưa' },
      { id: 'cafe', label: 'Đi Cafe', emoji: '☕', value: 'Quán cafe đẹp, trà sữa' },
      { id: 'alcohol', label: 'Đi Nhậu/Bar', emoji: '🥂', value: 'Quán nhậu, Pub, Bar, Cocktail' },
      { id: 'dessert', label: 'Ăn vặt/Kem', emoji: '🍦', value: 'Ăn vặt, kem, chè, bánh ngọt' },
      { id: 'view', label: 'Ngắm cảnh', emoji: '🌉', value: 'Nơi có view đẹp, ngắm cảnh, thoáng mát' },
    ]
  },
  {
    id: 'relationship',
    title: '❤️ Mối quan hệ',
    subtitle: 'Hai bạn đang ở giai đoạn nào?',
    singleSelect: true,
    data: [
      { id: 'first_date', label: 'First Date', emoji: '✨', value: 'Buổi hẹn đầu tiên, ấn tượng, lịch sự, không gian nói chuyện được' },
      { id: 'dating', label: 'Đang tìm hiểu', emoji: '🔍', value: 'Hẹn hò tìm hiểu, lãng mạn nhẹ nhàng' },
      { id: 'love', label: 'Yêu lâu', emoji: '🥰', value: 'Hẹn hò cặp đôi yêu lâu, hâm nóng tình cảm, thân mật' },
      { id: 'married', label: 'Vợ chồng', emoji: '💍', value: 'Vợ chồng hẹn hò, không gian ấm cúng, riêng tư' },
      { id: 'friends', label: 'Bạn thân', emoji: '🤜🤛', value: 'Đi ăn cùng bạn thân, thoải mái, vui vẻ, chém gió' },
      { id: 'crush', label: 'Cưa cẩm', emoji: '💘', value: 'Đi ăn với crush, không gian lãng mạn, gây ấn tượng' },
    ]
  },
  {
    id: 'time',
    title: '⏰ Thời điểm',
    singleSelect: true,
    data: [
      { id: 'morning', label: 'Sáng sớm', emoji: '☀️', value: 'Ăn sáng hẹn hò, cafe sáng' },
      { id: 'lunch', label: 'Buổi trưa', emoji: '🌤️', value: 'Ăn trưa hẹn hò' },
      { id: 'afternoon', label: 'Chiều tà', emoji: '🌇', value: 'Cafe chiều, ngắm hoàng hôn, ăn vặt' },
      { id: 'dinner', label: 'Tối lãng mạn', emoji: '🌙', value: 'Ăn tối hẹn hò lãng mạn, Dinner Date' },
      { id: 'late_night', label: 'Đêm muộn', emoji: '🦉', value: 'Ăn đêm, nhậu đêm, chill đêm' },
    ]
  },
  {
    id: 'vibe',
    title: '🎨 Phong cách (Vibe)',
    singleSelect: false,
    data: [
      { id: 'chill', label: 'Chill', emoji: '🍃', value: 'Không gian chill, thư giãn' },
      { id: 'romantic', label: 'Lãng mạn', emoji: '🌹', value: 'Không gian lãng mạn, nến và hoa' },
      { id: 'luxury', label: 'Sang chảnh', emoji: '💎', value: 'Nhà hàng sang trọng, fine dining, cao cấp' },
      { id: 'street', label: 'Vỉa hè', emoji: '🥢', value: 'Quán vỉa hè ngon, bụi bặm, local food' },
      { id: 'vintage', label: 'Cổ điển', emoji: '🎞️', value: 'Không gian vintage, hoài cổ, retro' },
      { id: 'lively', label: 'Sôi động', emoji: '🎉', value: 'Không gian sôi động, nhạc hay, vui vẻ' },
      { id: 'rooftop', label: 'Rooftop', emoji: '🌃', value: 'Rooftop view đẹp, ngắm thành phố' },
      { id: 'hidden', label: 'Hidden Gem', emoji: '💎', value: 'Quán núp hẻm, hidden bar, speakeasy' },
    ]
  },
  {
    id: 'personality',
    title: '🧠 Tính cách',
    singleSelect: false,
    data: [
      { id: 'introvert', label: 'Hướng nội', emoji: '🤫', value: 'Không gian yên tĩnh, ít người, riêng tư' },
      { id: 'extrovert', label: 'Hướng ngoại', emoji: '🥳', value: 'Không gian náo nhiệt, đông vui, cởi mở' },
      { id: 'adventurous', label: 'Thích khám phá', emoji: '🧭', value: 'Món ăn lạ, độc đáo, trải nghiệm mới' },
      { id: 'traditional', label: 'Truyền thống', emoji: 'non lá', value: 'Hương vị truyền thống, chuẩn vị' },
    ]
  },
  {
    id: 'mood',
    title: '🎭 Tâm trạng đặc biệt',
    singleSelect: true,
    data: [
      { id: 'breakup', label: 'Thất tình', emoji: '💔', value: 'An ủi tâm hồn, healing food' },
      { id: 'happy', label: 'Lãnh lương', emoji: '💸', value: 'Ăn mừng, tự thưởng, không lo về giá' },
      { id: 'drunk', label: 'Giải rượu', emoji: '🥴', value: 'Món nước nóng hổi, giải rượu' },
      { id: 'healthy', label: 'Eat Clean', emoji: '🥗', value: 'Healthy food, diet, low calo' },
      { id: 'stress', label: 'Xả Stress', emoji: '😤', value: 'Món cay nóng, ăn cho đã' },
    ]
  }
];
