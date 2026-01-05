import { Linking } from 'react-native';

// ========================
// Affiliate Config
// ========================
const MY_BASE_LINK = "https://go.isclix.com/deep_link/v6/5745279968396797953/4751584435713464237?sub4=oneatweb&url=";
const SHOPEE_SEARCH_BASE = "https://shopee.vn/search?keyword=";

// ========================
// Keywords để phân loại nguyên liệu
// ========================

// Nguyên liệu CÓ THỂ mua trên Shopee (gia vị, đồ khô, dụng cụ)
const SELLABLE_KEYWORDS = [
  // Gia vị
  'nước mắm', 'nước tương', 'xì dầu', 'dầu hào', 'mắm', 'tương', 'muối', 'đường', 
  'tiêu', 'ớt bột', 'bột ngọt', 'hạt nêm', 'bột canh', 'sa tế', 'tương ớt',
  'dấm', 'giấm', 'mè', 'vừng', 'dầu mè', 'dầu ăn', 'dầu olive', 'bơ',
  'mayonnaise', 'mayo', 'ketchup', 'tương cà', 'mù tạt', 'wasabi',
  
  // Đồ khô
  'bún khô', 'mì', 'phở khô', 'miến', 'nui', 'mì ý', 'pasta', 'bánh tráng',
  'gạo', 'nếp', 'bột mì', 'bột gạo', 'bột năng', 'bột bắp', 'bột chiên',
  'đậu phộng', 'lạc', 'hạt điều', 'hạnh nhân', 'óc chó',
  'nấm hương khô', 'mộc nhĩ khô', 'tôm khô', 'mực khô', 'cá khô',
  
  // Đồ hộp / đóng chai
  'cà chua đóng hộp', 'đậu đóng hộp', 'ngô đóng hộp', 'dưa chua', 'kim chi',
  'sữa đặc', 'sữa tươi', 'kem tươi', 'whipping cream', 'cheese', 'phô mai',
  'bột cacao', 'chocolate', 'socola',
  
  // Dụng cụ nấu ăn
  'chảo', 'nồi', 'dao', 'thớt', 'muỗng', 'đũa', 'bát', 'đĩa', 'tô',
  'máy xay', 'máy đánh trứng', 'khuôn', 'giấy nến', 'giấy bạc',
  'găng tay', 'tạp dề', 'khăn lau', 'hộp đựng',
  
  // Nguyên liệu đặc biệt / khó tìm
  'lá chanh', 'sả', 'riềng', 'nghệ', 'gừng bột', 'tỏi bột', 'hành bột',
  'quế', 'hồi', 'thảo quả', 'đinh hương', 'bạch đậu khấu',
  'lá dứa', 'vani', 'bột trà xanh', 'matcha',
  'rong biển', 'nori', 'wakame', 'kombu',
  'miso', 'đậu hũ', 'tofu', 'tempeh',
  
  // Nước uống / đồ pha chế
  'trà', 'cà phê', 'ca cao', 'bột', 'syrup', 'mật ong',
];

// Nguyên liệu KHÔNG NÊN tìm trên Shopee (đồ tươi, rau củ, thịt cá)
const NON_SELLABLE_KEYWORDS = [
  // Thịt tươi
  'thịt bò', 'thịt heo', 'thịt lợn', 'thịt gà', 'thịt vịt', 'thịt cừu',
  'ba chỉ', 'sườn', 'nạc', 'xương', 'giò', 'chả', 'nem', 'xúc xích tươi',
  
  // Hải sản tươi
  'cá', 'tôm tươi', 'cua', 'ghẹ', 'mực tươi', 'ốc', 'sò', 'hàu', 'nghêu',
  
  // Rau củ tươi
  'rau', 'cải', 'xà lách', 'rau muống', 'rau mồng tơi', 'bông cải',
  'cà rốt', 'khoai', 'củ cải', 'bí', 'mướp', 'su su',
  'cà chua', 'dưa leo', 'cà tím', 'ớt tươi', 'ớt chuông',
  'hành tây', 'hành lá', 'hành tím', 'tỏi tươi', 'gừng tươi',
  'ngò', 'húng', 'tía tô', 'kinh giới', 'rau thơm', 'rau mùi',
  
  // Trái cây tươi
  'cam', 'chanh', 'quýt', 'bưởi', 'xoài', 'chuối', 'táo', 'lê', 'nho',
  'dưa hấu', 'dưa lưới', 'thanh long', 'ổi', 'mận',
  
  // Trứng, sữa tươi
  'trứng gà', 'trứng vịt', 'trứng cút',
  
  // Nước
  'nước lọc', 'nước đá', 'đá viên',
];

// ========================
// Interfaces
// ========================
// Interfaces
// ========================
export interface AffiliateIngredient {
  original: string;
  cleanedName: string;
  isSellable: boolean;
  affiliateUrl: string | null;
}

// ========================
// Helper Functions
// ========================

/**
 * Kiểm tra nguyên liệu có thể bán trên Shopee không
 */
export function isSellableIngredient(ingredient: string): boolean {
  const lowerIngredient = ingredient.toLowerCase();
  
  // Kiểm tra có chứa từ khóa không bán được không
  const hasNonSellable = NON_SELLABLE_KEYWORDS.some(keyword => 
    lowerIngredient.includes(keyword.toLowerCase())
  );
  
  if (hasNonSellable) {
    return false;
  }
  
  // Kiểm tra có chứa từ khóa bán được không
  const hasSellable = SELLABLE_KEYWORDS.some(keyword => 
    lowerIngredient.includes(keyword.toLowerCase())
  );
  
  return hasSellable;
}

/**
 * Làm sạch tên nguyên liệu - loại bỏ định lượng
 * 
 * VD: "1 gói mì tôm" -> "Mì tôm"
 *     "200g nước mắm" -> "Nước mắm"
 */
export function cleanIngredientName(ingredient: string): string {
  let cleaned = ingredient.trim();
  
  // Loại bỏ định lượng ở đầu chuỗi
  // Pattern: số + đơn vị (g, ml, gói, chai, v.v.)
  cleaned = cleaned.replace(/^\d+[\.,]?\d*\s*(g|gr|gram|kg|kilogram|lạng|cân|ký|ml|l|lít|liter|cc|quả|trái|củ|cái|con|miếng|lát|khúc|nhánh|tép|bó|mớ|gói|hộp|chai|lon|túi|bịch|muỗng|thìa|chén|bát|cốc|ly)?\s*/i, '');
  
  // Loại bỏ phân số ở đầu (1/2, 1/4, v.v.)
  cleaned = cleaned.replace(/^[\d\/]+\s+/, '');
  
  // Loại bỏ các từ mô tả định lượng
  cleaned = cleaned.replace(/^(khoảng|chừng|độ|tầm|vừa đủ|một ít|chút|ít|nhiều|tuỳ khẩu vị)\s+/i, '');
  
  // Loại bỏ phần mục đích sử dụng ở cuối
  cleaned = cleaned.replace(/\s+(để|dùng để|cho|vào|làm|ướp|xào|chiên|luộc|hấp|nướng).*$/i, '');
  
  // Loại bỏ text trong ngoặc
  cleaned = cleaned.replace(/\s*\(.*?\)\s*/g, ' ');
  
  // Trim và chuẩn hóa khoảng trắng
  cleaned = cleaned.trim().replace(/\s+/g, ' ');
  
  // Viết hoa chữ cái đầu (nếu còn text)
  if (cleaned.length > 0) {
    cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }
  
  return cleaned;
}

/**
 * Tạo affiliate link cho Shopee
 * 
 * QUAN TRỌNG: Chỉ encode 1 lần để tránh lỗi double encoding
 * Base link đã có sẵn "url=" nên chỉ cần append Shopee URL đã encode
 */
export function createAffiliateLink(productName: string): string {
  // Tạo URL Shopee search với keyword
  const shopeeSearchUrl = `${SHOPEE_SEARCH_BASE}${encodeURIComponent(productName)}`;
  
  // Encode toàn bộ Shopee URL để append vào base link
  // CHỈ encode 1 lần ở đây
  const finalUrl = `${MY_BASE_LINK}${encodeURIComponent(shopeeSearchUrl)}`;
  
  console.log('🔗 [Affiliate] Product:', productName);
  console.log('🔗 [Affiliate] Final URL:', finalUrl);
  
  return finalUrl;
}

/**
 * Xử lý một nguyên liệu - trả về thông tin affiliate đầy đủ
 */
export function processIngredient(ingredient: string): AffiliateIngredient {
  const isSellable = isSellableIngredient(ingredient);
  const cleanedName = cleanIngredientName(ingredient);
  
  return {
    original: ingredient,
    cleanedName,
    isSellable,
    affiliateUrl: isSellable ? createAffiliateLink(cleanedName) : null,
  };
}

/**
 * Xử lý danh sách nguyên liệu
 */
export function processIngredients(ingredients: string[]): AffiliateIngredient[] {
  return ingredients.map(processIngredient);
}

/**
 * Lọc chỉ lấy nguyên liệu có thể mua
 */
export function getSellableIngredients(ingredients: string[]): AffiliateIngredient[] {
  return processIngredients(ingredients).filter(item => item.isSellable);
}

/**
 * Mở link affiliate
 */
export async function openAffiliateLink(url: string): Promise<boolean> {
  try {
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
      console.log('🛒 [Affiliate] Opened Shopee link');
      return true;
    } else {
      console.log('❌ [Affiliate] Cannot open URL:', url);
      return false;
    }
  } catch (error) {
    console.error('❌ [Affiliate] Error opening link:', error);
    return false;
  }
}
