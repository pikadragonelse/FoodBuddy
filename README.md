# 🍜 FoodBuddy - Trợ Lý Ẩm Thực AI

<p align="center">
  <img src="assets/images/icon.png" width="120" alt="FoodBuddy Logo">
</p>

<p align="center">
  <strong>Ứng dụng di động thông minh giúp bạn khám phá ẩm thực, tìm quán ăn và học nấu ăn</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Expo-54.0-blue?style=flat-square&logo=expo" alt="Expo">
  <img src="https://img.shields.io/badge/React_Native-0.81-61dafb?style=flat-square&logo=react" alt="React Native">
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178c6?style=flat-square&logo=typescript" alt="TypeScript">
  <img src="https://img.shields.io/badge/Gemini_AI-Powered-4285f4?style=flat-square&logo=google" alt="Gemini AI">
</p>

---

## 📖 Mục lục

- [Giới thiệu](#-giới-thiệu)
- [Bài toán giải quyết](#-bài-toán-giải-quyết)
- [Tính năng chính](#-tính-năng-chính)
- [Tech Stack](#-tech-stack)
- [Cấu trúc dự án](#-cấu-trúc-dự-án)
- [Cài đặt](#-cài-đặt)
- [Cấu hình môi trường](#-cấu-hình-môi-trường)
- [Chạy ứng dụng](#-chạy-ứng-dụng)
- [Kiến trúc hệ thống](#-kiến-trúc-hệ-thống)
- [Đóng góp](#-đóng-góp)

---

## 🎯 Giới thiệu

**FoodBuddy** là ứng dụng di động AI-powered giúp người dùng Việt Nam giải quyết câu hỏi muôn thuở: **"Hôm nay ăn gì?"**

Ứng dụng kết hợp sức mạnh của **Google Gemini AI** với dữ liệu địa điểm thực tế để mang đến trải nghiệm khám phá ẩm thực thông minh, cá nhân hóa và thú vị.

### 💡 Ý tưởng

Mỗi ngày, hàng triệu người Việt Nam đứng trước quyết định khó khăn: ăn gì, ăn ở đâu, nấu như thế nào? FoodBuddy ra đời để:

- **Gợi ý thông minh** dựa trên tâm trạng, sở thích và vị trí
- **Khám phá quán ngon** thật sự gần bạn với đánh giá thực tế
- **Học nấu ăn** với công thức chi tiết từng bước, có timer hỗ trợ
- **Hẹn hò ẩm thực** - tìm quán lãng mạn cho cặp đôi

---

## 🔧 Bài toán giải quyết

### 1. **"Hôm nay ăn gì?"** - Decision Fatigue
- **Vấn đề**: Người dùng mất thời gian suy nghĩ, không biết chọn món gì
- **Giải pháp**: AI gợi ý món ăn dựa trên tâm trạng, thời tiết, sức khỏe

### 2. **"Quán nào ngon gần đây?"** - Discovery Problem
- **Vấn đề**: Quá nhiều lựa chọn, khó phân biệt quán ngon/dở
- **Giải pháp**: Hệ thống Tier (Huyền Thoại/Hidden Gem/An Toàn) dựa trên rating + số lượng đánh giá

### 3. **"Nấu món này như thế nào?"** - Cooking Complexity
- **Vấn đề**: Công thức online dài dòng, khó follow
- **Giải pháp**: Công thức step-by-step với timer tích hợp, highlight bước quan trọng

### 4. **"Đi đâu hẹn hò?"** - Dating Spot Selection
- **Vấn đề**: Chọn quán phù hợp cho cặp đôi rất khó
- **Giải pháp**: Tab Dating với AI match quán theo mood, budget, relationship type

---

## ✨ Tính năng chính

### 🏠 **Tab Home - Khám phá**
- Tìm kiếm quán ăn theo từ khóa hoặc danh mục
- Filter theo khoảng cách (2km - 20km)
- Đổi vị trí tìm kiếm thủ công
- Hiển thị rating, số đánh giá, trạng thái mở/đóng cửa
- Tier system: ⭐ Huyền Thoại, 💎 Hidden Gem, ✅ An Toàn

### 💘 **Tab Dating - Food Blind Date**
- Chọn tags theo tâm trạng, mối quan hệ, loại hình
- AI matching quán phù hợp với style hẹn hò
- Swipe UI trực quan (Like/Nah)
- Gợi ý hoạt động và câu bắt chuyện
- Link Google Maps & Grab trực tiếp

### 📖 **Tab Cookbook - Công thức nấu ăn**
- Tìm kiếm công thức từ AI (cache thông minh)
- 2 chế độ: **Nấu tại nhà** (đơn giản) & **Chuẩn quán** (chuyên nghiệp)
- Timer tích hợp cho từng bước
- Highlight bước quan trọng/dễ sai
- Affiliate links mua nguyên liệu (Shopee)

### 💬 **Tab Chat - Trợ lý AI**
- Chat tự nhiên với FoodBuddy
- Gợi ý món theo tâm trạng
- Tìm quán trực tiếp trong chat (UI cards đẹp)
- Smart tags gợi ý câu hỏi tiếp theo
- Link chỉ đường Google Maps

---

## 🛠 Tech Stack

### **Frontend**
| Technology | Purpose |
|------------|---------|
| React Native 0.81 | Cross-platform mobile app |
| Expo SDK 54 | Development framework |
| Expo Router | File-based routing |
| TypeScript 5.9 | Type safety |
| NativeWind (Tailwind) | Styling |
| React Native Reanimated | Animations |

### **Backend & AI**
| Technology | Purpose |
|------------|---------|
| Google Gemini AI | NLP, recipe generation, smart matching |
| Supabase | Cloud database (PostgreSQL) |
| SQLite (Drizzle ORM) | Local caching |
| Track-Asia API | Restaurant/place data |
| SerpAPI | Google Places enrichment |
| Unsplash API | High-quality food images |

### **Monetization**
| Technology | Purpose |
|------------|---------|
| Google Mobile Ads | Banner & Interstitial ads |
| Shopee Affiliate | Ingredient purchase links |

---

## 📁 Cấu trúc dự án

```
FoodBuddy/
├── app/                    # Expo Router pages
│   ├── (tabs)/            # Bottom tab navigation
│   │   ├── index.tsx      # Home - Explore
│   │   ├── dating.tsx     # Food Blind Date
│   │   ├── cookbook.tsx   # Recipe search
│   │   └── chat.tsx       # AI Assistant
│   ├── cookbook/          # Recipe detail routes
│   └── _layout.tsx        # Root layout
│
├── components/            # Reusable components
│   ├── chat/             # Chat UI components
│   ├── common/           # Shared components
│   ├── explore/          # Explore tab components
│   ├── recipe/           # Recipe detail components
│   └── ui/               # Base UI components
│
├── screens/              # Main screen logic
│   ├── ChatScreen.tsx
│   ├── CookbookScreen.tsx
│   ├── ExploreScreen.tsx
│   └── RecipeDetailScreen.tsx
│
├── services/             # Business logic & APIs
│   ├── chatService.ts    # Gemini chat integration
│   ├── recipeService.ts  # Recipe generation + caching
│   ├── exploreService.ts # Restaurant search
│   ├── foodService.ts    # Dating tab logic
│   ├── trackAsia.ts      # Map/place API
│   ├── imageService.ts   # Unsplash integration
│   └── affiliateService.ts # Shopee links
│
├── hooks/                # Custom React hooks
│   ├── useExplore.ts     # Explore state management
│   ├── useRecipe.ts      # Recipe fetching
│   └── useInterstitialAd.ts # Ad management
│
├── constants/            # App constants
│   ├── theme.ts          # Colors (light/dark)
│   ├── categories.ts     # Food categories
│   ├── tagCategories.ts  # Dating tags
│   └── config.ts         # API configs
│
├── types/                # TypeScript definitions
├── styles/               # StyleSheet definitions
├── utils/                # Utility functions
└── db/                   # Database (Drizzle + SQLite)
```

---

## 🚀 Cài đặt

### Yêu cầu
- Node.js >= 18
- npm hoặc bun
- Xcode (cho iOS) hoặc Android Studio (cho Android)

### Bước 1: Clone repository
```bash
git clone https://github.com/your-username/FoodBuddy.git
cd FoodBuddy
```

### Bước 2: Cài đặt dependencies
```bash
npm install
# hoặc
bun install
```

### Bước 3: Cài đặt native dependencies cho iOS
```bash
cd ios && pod install && cd ..
```

---

## ⚙️ Cấu hình môi trường

Tạo file `.env` từ template:

```bash
cp .env.example .env
```

Điền các API keys:

```env
# Gemini AI (bắt buộc)
# Lấy tại: https://aistudio.google.com/apikey
EXPO_PUBLIC_GEMINI_API_KEY=your_gemini_api_key

# Unsplash (bắt buộc cho hình ảnh)
# Lấy tại: https://unsplash.com/developers
EXPO_PUBLIC_UNSPLASH_ACCESS_KEY=your_unsplash_key

# Supabase (cho cloud caching)
# Lấy tại: https://supabase.com/dashboard
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key

# SerpAPI (cho restaurant data)
# Lấy tại: https://serpapi.com
EXPO_PUBLIC_SERP_API_KEY=your_serp_key
```

---

## ▶️ Chạy ứng dụng

### Development Build (khuyến nghị)
Vì app sử dụng native modules (Google Ads), cần chạy development build:

```bash
# iOS
npx expo run:ios

# Android
npx expo run:android
```

### Expo Go (giới hạn)
Không hỗ trợ do có native modules. Sử dụng development build.

### Start Metro bundler
Sau khi build xong, những lần sau chỉ cần:

```bash
npx expo start
```

---

## 🏗 Kiến trúc hệ thống

```
┌─────────────────────────────────────────────────────────────┐
│                        FoodBuddy App                        │
└─────────────────────────────────────────────────────────────┘
                              │
         ┌────────────────────┼────────────────────┐
         ▼                    ▼                    ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│   Gemini AI     │ │   Track-Asia    │ │    Supabase     │
│  (Chat, Recipe, │ │ (Places, Maps)  │ │  (Cloud Cache)  │
│   Suggestions)  │ │                 │ │                 │
└─────────────────┘ └─────────────────┘ └─────────────────┘
         │                    │                    │
         └────────────────────┼────────────────────┘
                              ▼
                    ┌─────────────────┐
                    │  SQLite Cache   │
                    │   (Local DB)    │
                    └─────────────────┘
```

### Caching Strategy
1. **Layer 1**: Memory Cache (instant access)
2. **Layer 2**: SQLite Local Cache (offline support)
3. **Layer 3**: Supabase Cloud Cache (cross-device sync)
4. **Layer 4**: AI Generation (Gemini - fallback)

---

## 🎨 Theme System

Hỗ trợ **Light/Dark Mode** tự động theo system:

```typescript
const Colors = {
  light: {
    text: "#11181C",
    background: "#FFFFFF",
    tint: "#FF6B00",        // Brand orange
    textSecondary: "#687076",
    // ...
  },
  dark: {
    text: "#ECEDEE",
    background: "#151718",
    tint: "#FF6B00",
    textSecondary: "#9BA1A6",
    // ...
  }
};
```

---

## 📱 Screenshots

> *Đang cập nhật...*

---

## 🤝 Đóng góp

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

Private project - All rights reserved.

---

## 👨‍💻 Author

**FoodBuddy Team**

---

<p align="center">
  Made with ❤️ and 🍜 in Vietnam
</p>
