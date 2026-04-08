import { useState } from "react";
import { Search, Zap, TrendingUp, Target, Hash, Sparkles } from "lucide-react";
import FreeToolHero from "@/components/FreeToolHero";
import {
  ToolPanel,
  CopyButton,
  SuccessConfetti,
  EmptyState,
} from "@/components/free-tools";

interface HashtagEntry {
  tag: string;
  reach: "High" | "Medium" | "Low";
  competition: "High" | "Medium" | "Low";
}

interface NicheData {
  trending: HashtagEntry[];
  growing: HashtagEntry[];
  longtail: HashtagEntry[];
  tips: string[];
}

const HASHTAG_DB: Record<string, NicheData> = {
  Fitness: {
    trending: [
      { tag: "#Fitness", reach: "High", competition: "High" },
      { tag: "#WorkoutMotivation", reach: "High", competition: "High" },
      { tag: "#GymLife", reach: "High", competition: "High" },
      { tag: "#Transformation", reach: "High", competition: "High" },
      { tag: "#FitnessGoals", reach: "High", competition: "High" },
      { tag: "#FitnessJourney", reach: "High", competition: "High" },
      { tag: "#WorkoutVideo", reach: "High", competition: "High" },
      { tag: "#HealthyLifestyle", reach: "High", competition: "High" },
    ],
    growing: [
      { tag: "#HomeWorkout", reach: "Medium", competition: "Medium" },
      { tag: "#HIIT", reach: "Medium", competition: "Medium" },
      { tag: "#FitnessMotivation", reach: "Medium", competition: "Medium" },
      { tag: "#ExerciseTips", reach: "Medium", competition: "Medium" },
      { tag: "#WorkoutRoutine", reach: "Medium", competition: "Medium" },
      { tag: "#FitnessTips", reach: "Medium", competition: "Medium" },
      { tag: "#CoreWorkout", reach: "Medium", competition: "Medium" },
      { tag: "#BodyTransformation", reach: "Medium", competition: "Medium" },
    ],
    longtail: [
      { tag: "#30DayChallenge", reach: "Low", competition: "Low" },
      { tag: "#YogaLife", reach: "Low", competition: "Low" },
      { tag: "#PilatesClass", reach: "Low", competition: "Low" },
      { tag: "#CalisthenicStrength", reach: "Low", competition: "Low" },
      { tag: "#RunningGoals", reach: "Low", competition: "Low" },
      { tag: "#WeightLossJourney", reach: "Low", competition: "Low" },
      { tag: "#StrengthTraining", reach: "Low", competition: "Low" },
      { tag: "#PersonalTrainer", reach: "Low", competition: "Low" },
    ],
    tips: [
      "Mix trending + growing + longtail hashtags for maximum reach and engagement",
      "Use timing-specific tags like #MondayMotivation on relevant days",
      "Include niche-specific tags to target serious fitness enthusiasts",
    ],
  },
  Beauty: {
    trending: [
      { tag: "#MakeupTutorial", reach: "High", competition: "High" },
      { tag: "#BeautyHacks", reach: "High", competition: "High" },
      { tag: "#GlowUp", reach: "High", competition: "High" },
      { tag: "#BeautyTips", reach: "High", competition: "High" },
      { tag: "#SkinCareRoutine", reach: "High", competition: "High" },
      { tag: "#MakeupArtist", reach: "High", competition: "High" },
      { tag: "#BeautyAddict", reach: "High", competition: "High" },
      { tag: "#SkincareTips", reach: "High", competition: "High" },
    ],
    growing: [
      { tag: "#BeautyBlogger", reach: "Medium", competition: "Medium" },
      { tag: "#MakeupLook", reach: "Medium", competition: "Medium" },
      { tag: "#BeautyJunkie", reach: "Medium", competition: "Medium" },
      { tag: "#GlowingSkin", reach: "Medium", competition: "Medium" },
      { tag: "#BeautySecrets", reach: "Medium", competition: "Medium" },
      { tag: "#MakeupGoals", reach: "Medium", competition: "Medium" },
      { tag: "#FoundationRoutine", reach: "Medium", competition: "Medium" },
      { tag: "#BeautyReview", reach: "Medium", competition: "Medium" },
    ],
    longtail: [
      { tag: "#K-BeautyTips", reach: "Low", competition: "Low" },
      { tag: "#MinimalistMakeup", reach: "Low", competition: "Low" },
      { tag: "#CleanBeauty", reach: "Low", competition: "Low" },
      { tag: "#VeganBeauty", reach: "Low", competition: "Low" },
      { tag: "#SustainableBeauty", reach: "Low", competition: "Low" },
      { tag: "#GlassySkin", reach: "Low", competition: "Low" },
      { tag: "#NaturalMakeup", reach: "Low", competition: "Low" },
      { tag: "#BeautyOver40", reach: "Low", competition: "Low" },
    ],
    tips: [
      "Feature before-and-after visuals with transformation hashtags",
      "Use product-specific tags (#NiacinamideRoutine) for niche targeting",
      "Combine with time-specific tags (#SundaySkincare) for engagement boosts",
    ],
  },
  Food: {
    trending: [
      { tag: "#FoodTok", reach: "High", competition: "High" },
      { tag: "#Foodie", reach: "High", competition: "High" },
      { tag: "#RecipeIdeas", reach: "High", competition: "High" },
      { tag: "#CookingVideo", reach: "High", competition: "High" },
      { tag: "#FoodHacks", reach: "High", competition: "High" },
      { tag: "#EasyRecipes", reach: "High", competition: "High" },
      { tag: "#DessertRecipe", reach: "High", competition: "High" },
      { tag: "#FoodBlogger", reach: "High", competition: "High" },
    ],
    growing: [
      { tag: "#HomeMade", reach: "Medium", competition: "Medium" },
      { tag: "#FoodBlog", reach: "Medium", competition: "Medium" },
      { tag: "#FoodPhotography", reach: "Medium", competition: "Medium" },
      { tag: "#CookAtHome", reach: "Medium", competition: "Medium" },
      { tag: "#FoodInspo", reach: "Medium", competition: "Medium" },
      { tag: "#RecipeVideo", reach: "Medium", competition: "Medium" },
      { tag: "#CookingTips", reach: "Medium", competition: "Medium" },
      { tag: "#QuickMeals", reach: "Medium", competition: "Medium" },
    ],
    longtail: [
      { tag: "#HealthyEating", reach: "Low", competition: "Low" },
      { tag: "#VeganRecipes", reach: "Low", competition: "Low" },
      { tag: "#BudgetMeals", reach: "Low", competition: "Low" },
      { tag: "#QuickRecipes", reach: "Low", competition: "Low" },
      { tag: "#CulinaryArt", reach: "Low", competition: "Low" },
      { tag: "#FarmToTable", reach: "Low", competition: "Low" },
      { tag: "#MealPrepMonday", reach: "Low", competition: "Low" },
      { tag: "#TraditionalRecipe", reach: "Low", competition: "Low" },
    ],
    tips: [
      "Show the entire process: prep → cooking → plating for maximum engagement",
      "Use niche tags (#VegetarianRecipes, #GlutenFreeRecipes) for targeted audience",
      "Add timing hashtags (#WeekdayDinner, #BreakfastIdeas) for relevant timing",
    ],
  },
  Travel: {
    trending: [
      { tag: "#TravelTok", reach: "High", competition: "High" },
      { tag: "#Travel", reach: "High", competition: "High" },
      { tag: "#Adventure", reach: "High", competition: "High" },
      { tag: "#Wanderlust", reach: "High", competition: "High" },
      { tag: "#DestinationGuide", reach: "High", competition: "High" },
      { tag: "#ExploreMore", reach: "High", competition: "High" },
      { tag: "#TravelVlog", reach: "High", competition: "High" },
      { tag: "#TravelBlogger", reach: "High", competition: "High" },
    ],
    growing: [
      { tag: "#TravelTips", reach: "Medium", competition: "Medium" },
      { tag: "#HiddenGems", reach: "Medium", competition: "Medium" },
      { tag: "#TravelInspo", reach: "Medium", competition: "Medium" },
      { tag: "#BucketList", reach: "Medium", competition: "Medium" },
      { tag: "#CityGuide", reach: "Medium", competition: "Medium" },
      { tag: "#BeachTrip", reach: "Medium", competition: "Medium" },
      { tag: "#MountainTrail", reach: "Medium", competition: "Medium" },
      { tag: "#CulturalTravel", reach: "Medium", competition: "Medium" },
    ],
    longtail: [
      { tag: "#SoloTravel", reach: "Low", competition: "Low" },
      { tag: "#BudgetTravel", reach: "Low", competition: "Low" },
      { tag: "#EcoTourism", reach: "Low", competition: "Low" },
      { tag: "#DigitalNomad", reach: "Low", competition: "Low" },
      { tag: "#AdventureSeeker", reach: "Low", competition: "Low" },
      { tag: "#OffTheBeatenPath", reach: "Low", competition: "Low" },
      { tag: "#LocalExperience", reach: "Low", competition: "Low" },
      { tag: "#CameraTravel", reach: "Low", competition: "Low" },
    ],
    tips: [
      "Tag specific locations (#ParisVlog, #TokyoGuide) for geo-targeted views",
      "Use season tags (#SummerVacation, #WinterGetaway) for timely content",
      "Combine with accommodation tags (#AirbnbFind, #HotelReview) for monetization",
    ],
  },
  Gaming: {
    trending: [
      { tag: "#GamingTok", reach: "High", competition: "High" },
      { tag: "#Gaming", reach: "High", competition: "High" },
      { tag: "#Esports", reach: "High", competition: "High" },
      { tag: "#GamersOfTikTok", reach: "High", competition: "High" },
      { tag: "#GamingSetup", reach: "High", competition: "High" },
      { tag: "#ProGamer", reach: "High", competition: "High" },
      { tag: "#StreamerLife", reach: "High", competition: "High" },
      { tag: "#GamingCommunity", reach: "High", competition: "High" },
    ],
    growing: [
      { tag: "#GamePlay", reach: "Medium", competition: "Medium" },
      { tag: "#GameReview", reach: "Medium", competition: "Medium" },
      { tag: "#GamingMoments", reach: "Medium", competition: "Medium" },
      { tag: "#LevelUp", reach: "Medium", competition: "Medium" },
      { tag: "#FYPGaming", reach: "Medium", competition: "Medium" },
      { tag: "#GamingClip", reach: "Medium", competition: "Medium" },
      { tag: "#HighlightReel", reach: "Medium", competition: "Medium" },
      { tag: "#GamingTips", reach: "Medium", competition: "Medium" },
    ],
    longtail: [
      { tag: "#IndieGames", reach: "Low", competition: "Low" },
      { tag: "#Minecraft", reach: "Low", competition: "Low" },
      { tag: "#RobloxGamer", reach: "Low", competition: "Low" },
      { tag: "#RetroGaming", reach: "Low", competition: "Low" },
      { tag: "#SpeedRunner", reach: "Low", competition: "Low" },
      { tag: "#GamingTutorial", reach: "Low", competition: "Low" },
      { tag: "#ModdingCommunity", reach: "Low", competition: "Low" },
      { tag: "#CasualGaming", reach: "Low", competition: "Low" },
    ],
    tips: [
      "Use game-specific tags (#Valorant, #FortniteClip) for targeted gaming audience",
      "Add reaction/emotion tags (#ClutchWin, #EpicFail) for emotional engagement",
      "Combine with streamer tags (#TwitchStreamer) for community cross-promotion",
    ],
  },
  Fashion: {
    trending: [
      { tag: "#FashionTrend", reach: "High", competition: "High" },
      { tag: "#OutfitOfTheDay", reach: "High", competition: "High" },
      { tag: "#StyleInspo", reach: "High", competition: "High" },
      { tag: "#FashionHaul", reach: "High", competition: "High" },
      { tag: "#FashionTips", reach: "High", competition: "High" },
      { tag: "#LookBook", reach: "High", competition: "High" },
      { tag: "#FashionInfluencer", reach: "High", competition: "High" },
      { tag: "#StyleGuide", reach: "High", competition: "High" },
    ],
    growing: [
      { tag: "#FashionBlogger", reach: "Medium", competition: "Medium" },
      { tag: "#StreetStyle", reach: "Medium", competition: "Medium" },
      { tag: "#FashionGoals", reach: "Medium", competition: "Medium" },
      { tag: "#OutfitInspo", reach: "Medium", competition: "Medium" },
      { tag: "#FashionForward", reach: "Medium", competition: "Medium" },
      { tag: "#WardrobeEssentials", reach: "Medium", competition: "Medium" },
      { tag: "#StyleTips", reach: "Medium", competition: "Medium" },
      { tag: "#FashionReview", reach: "Medium", competition: "Medium" },
    ],
    longtail: [
      { tag: "#VintageStyle", reach: "Low", competition: "Low" },
      { tag: "#SustainableFashion", reach: "Low", competition: "Low" },
      { tag: "#MinimalistFashion", reach: "Low", competition: "Low" },
      { tag: "#Y2KStyle", reach: "Low", competition: "Low" },
      { tag: "#BodyPositiveFashion", reach: "Low", competition: "Low" },
      { tag: "#ThriftedStyle", reach: "Low", competition: "Low" },
      { tag: "#CasualStyle", reach: "Low", competition: "Low" },
      { tag: "#EcoFashion", reach: "Low", competition: "Low" },
    ],
    tips: [
      "Tag specific brands and price points for partnership opportunities",
      "Use seasonal tags (#SummerFashion, #WinterWardrobe) for timely content",
      "Combine with body-type tags (#PetiteFashion, #CurveFashion) for niche reach",
    ],
  },
  Tech: {
    trending: [
      { tag: "#TechTok", reach: "High", competition: "High" },
      { tag: "#Technology", reach: "High", competition: "High" },
      { tag: "#GadgetReview", reach: "High", competition: "High" },
      { tag: "#TechNews", reach: "High", competition: "High" },
      { tag: "#Innovation", reach: "High", competition: "High" },
      { tag: "#TechTrends", reach: "High", competition: "High" },
      { tag: "#Smartphone", reach: "High", competition: "High" },
      { tag: "#TechSetup", reach: "High", competition: "High" },
    ],
    growing: [
      { tag: "#GadgetTech", reach: "Medium", competition: "Medium" },
      { tag: "#AppReview", reach: "Medium", competition: "Medium" },
      { tag: "#SmartHome", reach: "Medium", competition: "Medium" },
      { tag: "#TechTips", reach: "Medium", competition: "Medium" },
      { tag: "#CyberSecurity", reach: "Medium", competition: "Medium" },
      { tag: "#AI", reach: "Medium", competition: "Medium" },
      { tag: "#ProductLaunch", reach: "Medium", competition: "Medium" },
      { tag: "#GadgetUnboxing", reach: "Medium", competition: "Medium" },
    ],
    longtail: [
      { tag: "#Coding", reach: "Low", competition: "Low" },
      { tag: "#WebDevelopment", reach: "Low", competition: "Low" },
      { tag: "#StartupLife", reach: "Low", competition: "Low" },
      { tag: "#EdTech", reach: "Low", competition: "Low" },
      { tag: "#BlockchainTech", reach: "Low", competition: "Low" },
      { tag: "#DevCommunity", reach: "Low", competition: "Low" },
      { tag: "#TechCareer", reach: "Low", competition: "Low" },
      { tag: "#OpenSource", reach: "Low", competition: "Low" },
    ],
    tips: [
      "Use product-specific tags (#iPhone15, #AdobeCreativeSuite) for reviews",
      "Add tutorial tags (#HowTo, #ProductGuide) for evergreen educational content",
      "Combine with career tags (#TechJobs, #DevLife) for B2B audience targeting",
    ],
  },
  Education: {
    trending: [
      { tag: "#Learning", reach: "High", competition: "High" },
      { tag: "#Education", reach: "High", competition: "High" },
      { tag: "#StudyTips", reach: "High", competition: "High" },
      { tag: "#StudentLife", reach: "High", competition: "High" },
      { tag: "#SkillsDevelopment", reach: "High", competition: "High" },
      { tag: "#MindsetGrowth", reach: "High", competition: "High" },
      { tag: "#OnlineLearning", reach: "High", competition: "High" },
      { tag: "#EducationContent", reach: "High", competition: "High" },
    ],
    growing: [
      { tag: "#TeachOnline", reach: "Medium", competition: "Medium" },
      { tag: "#LearningJourney", reach: "Medium", competition: "Medium" },
      { tag: "#OnlineCourse", reach: "Medium", competition: "Medium" },
      { tag: "#TutorialVideo", reach: "Medium", competition: "Medium" },
      { tag: "#LanguageLearning", reach: "Medium", competition: "Medium" },
      { tag: "#StudyMaterials", reach: "Medium", competition: "Medium" },
      { tag: "#MentorshipProgram", reach: "Medium", competition: "Medium" },
      { tag: "#CareerDevelopment", reach: "Medium", competition: "Medium" },
    ],
    longtail: [
      { tag: "#ACEYourExams", reach: "Low", competition: "Low" },
      { tag: "#HistoryLesson", reach: "Low", competition: "Low" },
      { tag: "#ScienceFacts", reach: "Low", competition: "Low" },
      { tag: "#CodingTutorial", reach: "Low", competition: "Low" },
      { tag: "#MathHelp", reach: "Low", competition: "Low" },
      { tag: "#ProfessionalDevelopment", reach: "Low", competition: "Low" },
      { tag: "#StudyWithMe", reach: "Low", competition: "Low" },
      { tag: "#PersonalGrowth", reach: "Low", competition: "Low" },
    ],
    tips: [
      "Use subject-specific tags (#BiologyLesson, #SpanishClass) for targeted learning",
      "Add student-life tags (#ExamSeason, #BackToSchool) for timely engagement",
      "Combine with platform tags (#Skillshare, #Coursera) for course promotion",
    ],
  },
  Music: {
    trending: [
      { tag: "#MusicTok", reach: "High", competition: "High" },
      { tag: "#Music", reach: "High", competition: "High" },
      { tag: "#OriginalMusic", reach: "High", competition: "High" },
      { tag: "#SingerSongwriter", reach: "High", competition: "High" },
      { tag: "#MusicProduction", reach: "High", competition: "High" },
      { tag: "#NewMusic", reach: "High", competition: "High" },
      { tag: "#MusicVideo", reach: "High", competition: "High" },
      { tag: "#IndieArtist", reach: "High", competition: "High" },
    ],
    growing: [
      { tag: "#CoverSong", reach: "Medium", competition: "Medium" },
      { tag: "#Musician", reach: "Medium", competition: "Medium" },
      { tag: "#BeatMaker", reach: "Medium", competition: "Medium" },
      { tag: "#ProducerLife", reach: "Medium", competition: "Medium" },
      { tag: "#MusicPromotion", reach: "Medium", competition: "Medium" },
      { tag: "#ArtistLife", reach: "Medium", competition: "Medium" },
      { tag: "#RecordingStudio", reach: "Medium", competition: "Medium" },
      { tag: "#VocalCoach", reach: "Medium", competition: "Medium" },
    ],
    longtail: [
      { tag: "#MusicGenre", reach: "Low", competition: "Low" },
      { tag: "#JazzMusic", reach: "Low", competition: "Low" },
      { tag: "#ClassicalMusic", reach: "Low", competition: "Low" },
      { tag: "#RapMusic", reach: "Low", competition: "Low" },
      { tag: "#InstrumentalMusic", reach: "Low", competition: "Low" },
      { tag: "#MusicEducation", reach: "Low", competition: "Low" },
      { tag: "#MusicCollaboration", reach: "Low", competition: "Low" },
      { tag: "#MusicCommunity", reach: "Low", competition: "Low" },
    ],
    tips: [
      "Use genre-specific tags (#AcousticMusic, #ElectronicMusic) for niche discovery",
      "Add mood tags (#ChilledVibes, #HypeMusic) for playlist algorithm targeting",
      "Combine with platform tags (#SpotifyPlaylist, #AppleMusic) for distribution reach",
    ],
  },
  Pets: {
    trending: [
      { tag: "#PetTok", reach: "High", competition: "High" },
      { tag: "#Pets", reach: "High", competition: "High" },
      { tag: "#DogMom", reach: "High", competition: "High" },
      { tag: "#CatLife", reach: "High", competition: "High" },
      { tag: "#DogLife", reach: "High", competition: "High" },
      { tag: "#AnimalLovers", reach: "High", competition: "High" },
      { tag: "#CutePets", reach: "High", competition: "High" },
      { tag: "#PetLife", reach: "High", competition: "High" },
    ],
    growing: [
      { tag: "#PetCare", reach: "Medium", competition: "Medium" },
      { tag: "#DogTraining", reach: "Medium", competition: "Medium" },
      { tag: "#PetTricks", reach: "Medium", competition: "Medium" },
      { tag: "#PetBehavior", reach: "Medium", competition: "Medium" },
      { tag: "#AnimalShortcuts", reach: "Medium", competition: "Medium" },
      { tag: "#PetVlog", reach: "Medium", competition: "Medium" },
      { tag: "#DogAdventures", reach: "Medium", competition: "Medium" },
      { tag: "#PetCommunity", reach: "Medium", competition: "Medium" },
    ],
    longtail: [
      { tag: "#RescuePets", reach: "Low", competition: "Low" },
      { tag: "#ExoticPets", reach: "Low", competition: "Low" },
      { tag: "#BirdLover", reach: "Low", competition: "Low" },
      { tag: "#AquariumLife", reach: "Low", competition: "Low" },
      { tag: "#FelineBehavior", reach: "Low", competition: "Low" },
      { tag: "#ServiceDog", reach: "Low", competition: "Low" },
      { tag: "#DogBreeds", reach: "Low", competition: "Low" },
      { tag: "#PetHealth", reach: "Low", competition: "Low" },
    ],
    tips: [
      "Tag specific breeds or animal types (#GoldenRetriever, #PersianCat) for targeting",
      "Use personality tags (#FunnyDog, #MischievousCat) for emotional engagement",
      "Combine with lifestyle tags (#DogFriendlyPlaces, #PetTravelGuide) for monetization",
    ],
  },
  Business: {
    trending: [
      { tag: "#Entrepreneur", reach: "High", competition: "High" },
      { tag: "#BusinessTips", reach: "High", competition: "High" },
      { tag: "#EntrepreneurLife", reach: "High", competition: "High" },
      { tag: "#MakeMoneyOnline", reach: "High", competition: "High" },
      { tag: "#BusinessGrowth", reach: "High", competition: "High" },
      { tag: "#SuccessMindset", reach: "High", competition: "High" },
      { tag: "#BusinessIdeaS", reach: "High", competition: "High" },
      { tag: "#SmallBusiness", reach: "High", competition: "High" },
    ],
    growing: [
      { tag: "#BusinessAdvice", reach: "Medium", competition: "Medium" },
      { tag: "#SideHustle", reach: "Medium", competition: "Medium" },
      { tag: "#OnlineBusiness", reach: "Medium", competition: "Medium" },
      { tag: "#CareerTips", reach: "Medium", competition: "Medium" },
      { tag: "#NetworkingTips", reach: "Medium", competition: "Medium" },
      { tag: "#StartupJourney", reach: "Medium", competition: "Medium" },
      { tag: "#BusinessStrategy", reach: "Medium", competition: "Medium" },
      { tag: "#LeadershipTips", reach: "Medium", competition: "Medium" },
    ],
    longtail: [
      { tag: "#SoloPreneur", reach: "Low", competition: "Low" },
      { tag: "#FreelanceLife", reach: "Low", competition: "Low" },
      { tag: "#DigitalMarketing", reach: "Low", competition: "Low" },
      { tag: "#StartupTips", reach: "Low", competition: "Low" },
      { tag: "#ProductiveTips", reach: "Low", competition: "Low" },
      { tag: "#LeadershipSkills", reach: "Low", competition: "Low" },
      { tag: "#FinancialLiteracy", reach: "Low", competition: "Low" },
      { tag: "#EcommerceTips", reach: "Low", competition: "Low" },
    ],
    tips: [
      "Use B2B-specific tags (#B2BSales, #SaaS) to reach business audiences",
      "Add value-focused tags (#MoneySavingTips, #ProductivityHacks) for engagement",
      "Combine with industry tags (#MarketingTips, #SalesStrategy) for niche authority",
    ],
  },
  Comedy: {
    trending: [
      { tag: "#Comedy", reach: "High", competition: "High" },
      { tag: "#Funny", reach: "High", competition: "High" },
      { tag: "#ComedySketch", reach: "High", competition: "High" },
      { tag: "#Laugh", reach: "High", competition: "High" },
      { tag: "#FunnyVideos", reach: "High", competition: "High" },
      { tag: "#Relatable", reach: "High", competition: "High" },
      { tag: "#ComedyContent", reach: "High", competition: "High" },
      { tag: "#Comedian", reach: "High", competition: "High" },
    ],
    growing: [
      { tag: "#ComedyAct", reach: "Medium", competition: "Medium" },
      { tag: "#Prank", reach: "Medium", competition: "Medium" },
      { tag: "#Meme", reach: "Medium", competition: "Medium" },
      { tag: "#FunnyContent", reach: "Medium", competition: "Medium" },
      { tag: "#ComedyGold", reach: "Medium", competition: "Medium" },
      { tag: "#ViralComedy", reach: "Medium", competition: "Medium" },
      { tag: "#ComedyTok", reach: "Medium", competition: "Medium" },
      { tag: "#Hilarious", reach: "Medium", competition: "Medium" },
    ],
    longtail: [
      { tag: "#DarkHumor", reach: "Low", competition: "Low" },
      { tag: "#SituationalComedy", reach: "Low", competition: "Low" },
      { tag: "#WordPlay", reach: "Low", competition: "Low" },
      { tag: "#PhysicalComedy", reach: "Low", competition: "Low" },
      { tag: "#SatireComedy", reach: "Low", competition: "Low" },
      { tag: "#StandUpComedy", reach: "Low", competition: "Low" },
      { tag: "#ComedyRoutine", reach: "Low", competition: "Low" },
      { tag: "#ImprovComedy", reach: "Low", competition: "Low" },
    ],
    tips: [
      "Use emotional response tags (#MakeMeLaugh, #LaughedTooHard) for engagement",
      "Add trend-specific tags to participate in viral challenges and memes",
      "Combine with genre tags (#ParodySongs, #ComedyDuets) for collaboration reach",
    ],
  },
  "Health/Wellness": {
    trending: [
      { tag: "#Wellness", reach: "High", competition: "High" },
      { tag: "#HealthTips", reach: "High", competition: "High" },
      { tag: "#MentalHealth", reach: "High", competition: "High" },
      { tag: "#SelfCare", reach: "High", competition: "High" },
      { tag: "#HealthyLiving", reach: "High", competition: "High" },
      { tag: "#Meditation", reach: "High", competition: "High" },
      { tag: "#WellnessJourney", reach: "High", competition: "High" },
      { tag: "#MindBodySoul", reach: "High", competition: "High" },
    ],
    growing: [
      { tag: "#MentalWellness", reach: "Medium", competition: "Medium" },
      { tag: "#AnxietyRelief", reach: "Medium", competition: "Medium" },
      { tag: "#StressManagement", reach: "Medium", competition: "Medium" },
      { tag: "#HolisticHealth", reach: "Medium", competition: "Medium" },
      { tag: "#NutritionTips", reach: "Medium", competition: "Medium" },
      { tag: "#SelfLove", reach: "Medium", competition: "Medium" },
      { tag: "#BodyPositivity", reach: "Medium", competition: "Medium" },
      { tag: "#EnergyHealing", reach: "Medium", competition: "Medium" },
    ],
    longtail: [
      { tag: "#Mindfulness", reach: "Low", competition: "Low" },
      { tag: "#YogaForHealth", reach: "Low", competition: "Low" },
      { tag: "#AyurvedicHealth", reach: "Low", competition: "Low" },
      { tag: "#HolisticWellness", reach: "Low", competition: "Low" },
      { tag: "#GutHealth", reach: "Low", competition: "Low" },
      { tag: "#SleepTips", reach: "Low", competition: "Low" },
      { tag: "#NaturalRemedy", reach: "Low", competition: "Low" },
      { tag: "#WellnessCoach", reach: "Low", competition: "Low" },
    ],
    tips: [
      "Use therapeutic tags (#AnxietyTips, #DepressionHelp) for mental health content",
      "Combine with practice tags (#MeditationDaily, #YogaFlow) for routine engagement",
      "Add community tags (#WellnessCommunity, #SelfCareTips) for supportive audiences",
    ],
  },
  Photography: {
    trending: [
      { tag: "#Photography", reach: "High", competition: "High" },
      { tag: "#Photographer", reach: "High", competition: "High" },
      { tag: "#PhotoOfTheDay", reach: "High", competition: "High" },
      { tag: "#NaturePhotography", reach: "High", competition: "High" },
      { tag: "#PortraitPhotography", reach: "High", competition: "High" },
      { tag: "#PhototipS", reach: "High", competition: "High" },
      { tag: "#CameraWork", reach: "High", competition: "High" },
      { tag: "#PhotographyTips", reach: "High", competition: "High" },
    ],
    growing: [
      { tag: "#InstaPhoto", reach: "Medium", competition: "Medium" },
      { tag: "#VisualArt", reach: "Medium", competition: "Medium" },
      { tag: "#ArtisticPhotography", reach: "Medium", competition: "Medium" },
      { tag: "#PhotoEditing", reach: "Medium", competition: "Medium" },
      { tag: "#CameraSettings", reach: "Medium", competition: "Medium" },
      { tag: "#PhotographyLife", reach: "Medium", competition: "Medium" },
      { tag: "#CreativePhotography", reach: "Medium", competition: "Medium" },
      { tag: "#LensArt", reach: "Medium", competition: "Medium" },
    ],
    longtail: [
      { tag: "#MacroPhotography", reach: "Low", competition: "Low" },
      { tag: "#LandscapePhotography", reach: "Low", competition: "Low" },
      { tag: "#StreetPhotography", reach: "Low", competition: "Low" },
      { tag: "#AerialPhotography", reach: "Low", competition: "Low" },
      { tag: "#UnderwaterPhotography", reach: "Low", competition: "Low" },
      { tag: "#CanonPhotography", reach: "Low", competition: "Low" },
      { tag: "#NikonPhotography", reach: "Low", competition: "Low" },
      { tag: "#RawProcessing", reach: "Low", competition: "Low" },
    ],
    tips: [
      "Use equipment tags (#CanonR5, #SonyA7IV) to appeal to tech-savvy photographers",
      "Add technique tags (#GoldenHour, #LongExposure) for educational reach",
      "Combine with subject tags (#WildlifePicture, #ArchitecturePhoto) for niche audiences",
    ],
  },
  "DIY/Craft": {
    trending: [
      { tag: "#DIY", reach: "High", competition: "High" },
      { tag: "#DIYProject", reach: "High", competition: "High" },
      { tag: "#Craft", reach: "High", competition: "High" },
      { tag: "#CraftIdeas", reach: "High", competition: "High" },
      { tag: "#HandMade", reach: "High", competition: "High" },
      { tag: "#DIYHome", reach: "High", competition: "High" },
      { tag: "#CreativeCrafts", reach: "High", competition: "High" },
      { tag: "#ArtAndCraft", reach: "High", competition: "High" },
    ],
    growing: [
      { tag: "#DIYTutorial", reach: "Medium", competition: "Medium" },
      { tag: "#CraftTutorial", reach: "Medium", competition: "Medium" },
      { tag: "#DIYDecorations", reach: "Medium", competition: "Medium" },
      { tag: "#HomeImprovement", reach: "Medium", competition: "Medium" },
      { tag: "#DIYWoodworking", reach: "Medium", competition: "Medium" },
      { tag: "#CraftSupplies", reach: "Medium", competition: "Medium" },
      { tag: "#UpcyclingProject", reach: "Medium", competition: "Medium" },
      { tag: "#DIYRoomDecor", reach: "Medium", competition: "Medium" },
    ],
    longtail: [
      { tag: "#Knitting", reach: "Low", competition: "Low" },
      { tag: "#Crochet", reach: "Low", competition: "Low" },
      { tag: "#Sewing", reach: "Low", competition: "Low" },
      { tag: "#Jewelry", reach: "Low", competition: "Low" },
      { tag: "#Embroidery", reach: "Low", competition: "Low" },
      { tag: "#PaperCraft", reach: "Low", competition: "Low" },
      { tag: "#Woodworking", reach: "Low", competition: "Low" },
      { tag: "#ArtStudio", reach: "Low", competition: "Low" },
    ],
    tips: [
      "Show step-by-step process with clear transitions for tutorial engagement",
      "Use budget-friendly tags (#BudgetCraft, #RecycledMaterial) for accessibility",
      "Combine with skill-level tags (#EasyCraft, #AdvancedWoodworking) for audience match",
    ],
  },
};

const OPTIMAL_MIX = {
  trending: 5,
  growing: 8,
  longtail: 7,
  total: 20,
};

const NICHE_ICONS: Record<string, string> = {
  Fitness: "💪",
  Beauty: "💄",
  Food: "🍔",
  Travel: "✈️",
  Gaming: "🎮",
  Fashion: "👗",
  Tech: "⚡",
  Education: "📚",
  Music: "🎵",
  Pets: "🐾",
  Business: "💼",
  Comedy: "😂",
  "Health/Wellness": "🧘",
  Photography: "📸",
  "DIY/Craft": "🎨",
};

const HashtagGenerator = () => {
  const [selectedNiche, setSelectedNiche] = useState<keyof typeof HASHTAG_DB>("Fitness");
  const [keywordInput, setKeywordInput] = useState("");
  const [copiedState, setCopiedState] = useState<string | null>(null);
  const [hasGenerated, setHasGenerated] = useState(false);

  const niche = HASHTAG_DB[selectedNiche];

  const optimalMixHashtags = [
    ...niche.trending.slice(0, OPTIMAL_MIX.trending),
    ...niche.growing.slice(0, OPTIMAL_MIX.growing),
    ...niche.longtail.slice(0, OPTIMAL_MIX.longtail),
  ];

  const optimalMixText = optimalMixHashtags.map((h) => h.tag).join(" ");
  const trendingText = niche.trending.map((h) => h.tag).join(" ");
  const growingText = niche.growing.map((h) => h.tag).join(" ");
  const longtailText = niche.longtail.map((h) => h.tag).join(" ");

  const copyToClipboard = (text: string, itemId: string) => {
    const tags = Array.isArray(text) ? text.map((h: HashtagEntry) => h.tag).join(" ") : text;
    navigator.clipboard.writeText(tags);
    setCopiedState(itemId);
    setHasGenerated(true);
    setTimeout(() => setCopiedState(null), 2000);
  };

  const copyOptimalMix = () => {
    navigator.clipboard.writeText(optimalMixText);
    setCopiedState("optimal");
    setHasGenerated(true);
    setTimeout(() => setCopiedState(null), 2000);
  };

  const handleSelectNiche = (key: keyof typeof HASHTAG_DB) => {
    setSelectedNiche(key);
    setHasGenerated(true);
  };

  const renderTagGrid = (
    items: HashtagEntry[],
    keyPrefix: string,
  ) => (
    <div className="flex flex-wrap gap-2">
      {items.map((item, i) => (
        <button
          key={`${keyPrefix}-${i}`}
          type="button"
          onClick={() => copyToClipboard(item.tag, `${keyPrefix}-${i}`)}
          className="rounded-full bg-violet-50 dark:bg-violet-950/30 text-violet-700 dark:text-violet-300 px-3 py-1.5 text-sm border border-violet-200/50 dark:border-violet-800/40 hover:scale-105 hover:shadow-sm transition-transform"
        >
          {item.tag}
        </button>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-violet-50/30 dark:to-violet-950/10 p-4 sm:p-8">
      <SuccessConfetti trigger={hasGenerated} />
      <div className="max-w-6xl mx-auto space-y-6">
        <FreeToolHero toolId="hashtag-generator" />

        <div className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-2 space-y-6">
            <ToolPanel
              title="Configure"
              description="Pick a niche and add seed keywords"
              icon={<Hash className="h-5 w-5" />}
            >
              <div className="space-y-6">
                <div>
                  <label className="block mb-2 text-sm font-semibold text-foreground">
                    Keywords
                  </label>
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                    <input
                      type="text"
                      value={keywordInput}
                      onChange={(e) => setKeywordInput(e.target.value)}
                      placeholder="fitness, workout tips..."
                      className="w-full pl-11 pr-4 py-3 rounded-xl border border-border/60 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                    />
                  </div>
                </div>

                <div>
                  <label className="block mb-3 text-sm font-semibold text-foreground">
                    Niche
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {Object.keys(HASHTAG_DB).map((nicheKey) => (
                      <button
                        key={nicheKey}
                        type="button"
                        onClick={() => handleSelectNiche(nicheKey as keyof typeof HASHTAG_DB)}
                        className={`rounded-xl px-3 py-2 text-xs sm:text-sm font-medium transition-all border ${
                          selectedNiche === nicheKey
                            ? "bg-violet-600 text-white border-violet-600 shadow-md shadow-violet-500/25"
                            : "border-border/60 bg-background hover:border-violet-400/60 hover:bg-violet-50 dark:hover:bg-violet-950/20 text-foreground"
                        }`}
                      >
                        {nicheKey}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={copyOptimalMix}
                  className="w-full bg-violet-600 hover:bg-violet-700 text-white rounded-xl shadow-lg shadow-violet-500/25 px-6 py-3 font-semibold flex items-center justify-center gap-2"
                >
                  <Sparkles className="h-4 w-4" />
                  {copiedState === "optimal" ? `Copied ${OPTIMAL_MIX.total} tags` : "Generate Optimal Mix"}
                </button>
              </div>
            </ToolPanel>

            <ToolPanel
              title={`Pro Tips for ${selectedNiche}`}
              icon={<Zap className="h-5 w-5" />}
              size="compact"
            >
              <ul className="space-y-2.5">
                {niche.tips.map((tip, i) => (
                  <li key={i} className="flex gap-2 text-sm text-muted-foreground">
                    <span className="text-violet-600 font-bold">•</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </ToolPanel>
          </div>

          <div className="lg:col-span-3 space-y-6">
            <ToolPanel
              title={`Optimal Mix for ${selectedNiche}`}
              description={`${OPTIMAL_MIX.trending} trending + ${OPTIMAL_MIX.growing} growing + ${OPTIMAL_MIX.longtail} long-tail`}
              icon={<Zap className="h-5 w-5" />}
              toolbar={<CopyButton value={optimalMixText} label={`Copy all (${OPTIMAL_MIX.total})`} />}
            >
              <div className="space-y-4">
                <div className="h-2.5 w-full rounded-full bg-muted/40 overflow-hidden flex">
                  <div className="h-full bg-violet-500" style={{ width: `${(OPTIMAL_MIX.trending / OPTIMAL_MIX.total) * 100}%` }} />
                  <div className="h-full bg-fuchsia-500" style={{ width: `${(OPTIMAL_MIX.growing / OPTIMAL_MIX.total) * 100}%` }} />
                  <div className="h-full bg-violet-300" style={{ width: `${(OPTIMAL_MIX.longtail / OPTIMAL_MIX.total) * 100}%` }} />
                </div>
                <div className="flex flex-wrap gap-2">
                  {optimalMixHashtags.map((item, i) => (
                    <span
                      key={`mix-${i}`}
                      className="rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-600 text-white px-3 py-1.5 text-sm font-medium shadow-sm"
                    >
                      {item.tag}
                    </span>
                  ))}
                </div>
              </div>
            </ToolPanel>

            <ToolPanel
              title="Trending"
              description="High reach, high competition"
              icon={<TrendingUp className="h-5 w-5" />}
              toolbar={<CopyButton value={trendingText} label="Copy all" />}
            >
              {renderTagGrid(niche.trending, "trending")}
            </ToolPanel>

            <ToolPanel
              title="Growing"
              description="Balanced reach and engagement"
              icon={<TrendingUp className="h-5 w-5" />}
              toolbar={<CopyButton value={growingText} label="Copy all" />}
            >
              {renderTagGrid(niche.growing, "growing")}
            </ToolPanel>

            <ToolPanel
              title="Long-tail"
              description="Niche targeting, lower competition"
              icon={<Target className="h-5 w-5" />}
              toolbar={<CopyButton value={longtailText} label="Copy all" />}
            >
              {renderTagGrid(niche.longtail, "longtail")}
            </ToolPanel>
          </div>
        </div>

      </div>
    </div>
  );
};

export default HashtagGenerator;
