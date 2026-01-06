import { StyleSheet } from "react-native";

export const exploreStyles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 15,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: "800",
    letterSpacing: -1,
  },
  headerSubtitle: {
    fontSize: 15,
    marginTop: 4,
  },
  // Location Display
  locationBtn: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 12,
  },
  locationText: {
    fontSize: 13,
    fontWeight: "600",
    marginRight: 8,
    flex: 1,
  },
  locationChangeBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  locationChangeBtnText: {
    fontSize: 10,
    fontWeight: "700",
  },
  // Location Modal
  locationModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  locationModalContent: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: 40,
  },
  locationModalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  locationModalTitle: {
    fontSize: 22,
    fontWeight: "700",
  },
  locationModalCloseBtn: {
    padding: 8,
  },
  locationModalCloseText: {
    fontSize: 18,
    fontWeight: "600",
  },
  locationModalLabel: {
    fontSize: 14,
    marginBottom: 8,
  },
  locationModalInput: {
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  locationModalSubmitBtn: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  locationModalSubmitText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
  },
  locationModalGpsBtn: {
    marginTop: 16,
    paddingVertical: 12,
    alignItems: "center",
  },
  locationModalGpsText: {
    fontWeight: "600",
  },
  // Search
  searchContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    marginBottom: 16,
    gap: 10,
  },
  searchInputWrapper: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    paddingHorizontal: 16,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 14,
  },
  clearBtn: {
    padding: 6,
  },
  clearBtnText: {
    fontSize: 16,
    fontWeight: "500",
  },
  searchBtn: {
    paddingHorizontal: 24,
    borderRadius: 16,
    justifyContent: "center",
  },
  searchBtnText: {
    color: "#FFF",
    fontWeight: "700",
    fontSize: 16,
  },
  // Hero Section
  heroSection: {
    marginHorizontal: 20,
    marginBottom: 24,
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    borderRadius: 20,
  },
  heroEmoji: {
    fontSize: 48,
    marginRight: 16,
  },
  heroContent: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 4,
  },
  heroSubtitle: {
    fontSize: 14,
  },
  // Tag Section
  tagSection: {
    marginBottom: 24,
  },
  sectionHeader: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  sectionSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  tagsScroll: {
    paddingHorizontal: 16,
    gap: 10,
  },
  // Modern Tag
  modernTag: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 25,
    borderWidth: 1.5,
    gap: 8,
  },
  tagIcon: {
    fontSize: 18,
  },
  tagText: {
    fontSize: 14,
    fontWeight: "600",
  },
  tagCheck: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "rgba(255,255,255,0.3)",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 4,
  },
  tagCheckText: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "bold",
  },
  // Selected Tags Bar
  selectedBar: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginBottom: 16,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  selectedTagsScroll: {
    flexDirection: "row",
    paddingRight: 12,
    gap: 8,
  },
  selectedTag: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    gap: 6,
  },
  selectedTagIcon: {
    fontSize: 14,
  },
  selectedTagText: {
    color: "#FFF",
    fontWeight: "600",
    fontSize: 13,
  },
  removeTagBtn: {
    marginLeft: 4,
  },
  removeTagText: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 18,
    fontWeight: "bold",
  },
  selectedBarActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginLeft: 12,
  },
  clearAllBtn: {
    padding: 6,
  },
  clearAllText: {
    fontSize: 13,
    fontWeight: "500",
  },
  searchSelectedBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  searchSelectedText: {
    color: "#FFF",
    fontWeight: "700",
    fontSize: 14,
  },
  // Inline Tags (compact - below search bar)
  inlineTagsContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginTop: -4,
    marginBottom: 12,
    paddingRight: 8,
  },
  inlineTagsScroll: {
    flexDirection: "row",
    gap: 8,
    paddingRight: 8,
  },
  inlineTag: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 16,
    gap: 4,
  },
  inlineTagIcon: {
    fontSize: 12,
  },
  inlineTagText: {
    color: "#FFF",
    fontWeight: "600",
    fontSize: 12,
  },
  inlineTagRemove: {
    marginLeft: 2,
  },
  inlineTagRemoveText: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
    fontWeight: "bold",
  },
  clearTagsBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  clearTagsText: {
    fontSize: 12,
    fontWeight: "500",
  },
  // Categories
  categoriesScroll: {
    flex: 1,
  },
  categoriesContent: {
    paddingTop: 8,
  },
  // Results
  resultsContainer: {
    flex: 1,
  },
  resultsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  resultsTitle: {
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
  },
  clearLink: {
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 10,
  },
  resultsList: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  // Empty State
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: 24,
  },
  retryBtn: {
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 25,
  },
  retryBtnText: {
    color: "#FFF",
    fontWeight: "700",
    fontSize: 15,
  },
  // Skeleton
  skeletonContainer: {
    paddingHorizontal: 20,
  },
  skeletonCard: {
    flexDirection: "row",
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
  },
  skeletonImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
  },
  skeletonContent: {
    flex: 1,
    marginLeft: 12,
    justifyContent: "center",
  },
  skeletonText: {
    height: 14,
    borderRadius: 6,
    marginBottom: 8,
  },
  // Tips
  tipsContainer: {
    marginHorizontal: 20,
    marginTop: 8,
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
  },
  tipsTitle: {
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 8,
  },
  tipsText: {
    fontSize: 14,
    lineHeight: 22,
  },
  // Distance Filter
  distanceSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  distanceTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 12,
  },
  distanceScroll: {
    flexDirection: "row",
    gap: 10,
  },
  distancePill: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 25,
    borderWidth: 1.5,
  },
  distancePillText: {
    fontSize: 14,
    fontWeight: "600",
  },
  // Load More Button
  loadMoreBtn: {
    marginTop: 16,
    marginBottom: 100,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  loadMoreText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  // Loading Screen
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  loadingIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(255, 107, 0, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingIcon: {
    fontSize: 48,
  },
  loadingQuote: {
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 24,
    lineHeight: 26,
  },
  loadingSubtext: {
    fontSize: 14,
    marginTop: 8,
    textAlign: "center",
  },
});
