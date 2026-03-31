import { useState } from "react";
import { Copy, Check, Search, Zap, TrendingUp, Target } from "lucide-react";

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

  const niche = HASHTAG_DB[selectedNiche];

  const optimalMixHashtags = [
    ...niche.trending.slice(0, OPTIMAL_MIX.trending),
    ...niche.growing.slice(0, OPTIMAL_MIX.growing),
    ...niche.longtail.slice(0, OPTIMAL_MIX.longtail),
  ];

  const copyToClipboard = (text: string, itemId: string) => {
    const tags = Array.isArray(text) ? text.map((h) => h.tag).join(" ") : text;
    navigator.clipboard.writeText(tags);
    setCopiedState(itemId);
    setTimeout(() => setCopiedState(null), 2000);
  };

  const copyOptimalMix = () => {
    const combined = optimalMixHashtags.map((h) => h.tag).join(" ");
    navigator.clipboard.writeText(combined);
    setCopiedState("optimal");
    setTimeout(() => setCopiedState(null), 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-primary/5 p-4 sm:p-8">
      <style>{`
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes scaleIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
        @keyframes popIn { 0% { opacity: 0; transform: scale(0.8); } 70% { transform: scale(1.05); } 100% { opacity: 1; transform: scale(1); } }
        @keyframes slideDown { from { opacity: 0; max-height: 0; } to { opacity: 1; max-height: 500px; } }
        @keyframes copyFlash { 0% { background-color: transparent; } 50% { background-color: hsl(var(--primary) / 0.15); } 100% { background-color: transparent; } }
        @keyframes shimmer { 0%, 100% { opacity: 0.4; } 50% { opacity: 1; } }
        @keyframes slideInFromRight { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
        .animate-fade-in-up { animation: fadeInUp 0.5s ease-out forwards; }
        .animate-scale-in { animation: scaleIn 0.4s ease-out forwards; }
        .animate-pop-in { animation: popIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
        .animate-slide-down { animation: slideDown 0.3s ease-out forwards; }
        .animate-slide-in-right { animation: slideInFromRight 0.4s ease-out forwards; }
        .copy-flash { animation: copyFlash 0.6s ease-out; }
        .niche-pill { animation: fadeInUp 0.5s ease-out forwards; }
        .hashtag-chip { animation: popIn 0.3s ease-out forwards; }
        .stagger-1 { animation-delay: 0.05s; }
        .stagger-2 { animation-delay: 0.1s; }
        .stagger-3 { animation-delay: 0.15s; }
        .stagger-4 { animation-delay: 0.2s; }
        .stagger-5 { animation-delay: 0.25s; }
        .group:hover .group-hover\\:opacity-100 { opacity: 1 !important; }
      `}</style>

      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header Section */}
        <div className="animate-fade-in-up mb-8">
          <div className="text-center space-y-3">
            <h1 className="text-4xl sm:text-5xl font-bold bg-gradient-to-r from-primary via-primary to-primary/80 bg-clip-text text-transparent">
              Hashtag Generator
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto">
              Generate optimal hashtag mixes to maximize your content reach on social media
            </p>
          </div>
        </div>

        {/* Keyword Input + Niche Selector */}
        <div className="animate-fade-in-up stagger-1 rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-6 sm:p-8 shadow-lg hover:shadow-xl transition-shadow duration-300">
          <label className="block mb-5 text-lg font-semibold text-foreground flex items-center gap-2">
            <span className="text-2xl">🔍</span>
            Step 1: Add Your Keywords
          </label>
          <div className="relative mb-8">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              placeholder="e.g., fitness motivation, workout tips, gym life..."
              className="w-full pl-12 pr-4 py-3 rounded-xl h-12 border border-border/40 bg-background/50 text-base text-foreground placeholder-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 shadow-sm transition-all duration-200 hover:border-border/60"
            />
          </div>

          <label className="block mb-4 text-lg font-semibold text-foreground flex items-center gap-2">
            <span className="text-2xl">🎯</span>
            Step 2: Select Your Niche
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {Object.keys(HASHTAG_DB).map((nicheKey, idx) => (
              <button
                key={nicheKey}
                onClick={() => setSelectedNiche(nicheKey as keyof typeof HASHTAG_DB)}
                className={`niche-pill rounded-xl px-4 py-2.5 font-medium transition-all duration-200 text-sm sm:text-base border flex items-center justify-center gap-2 whitespace-nowrap ${
                  selectedNiche === nicheKey
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/30 scale-[1.02] border-primary"
                    : "border-border/40 bg-background/40 hover:bg-primary/5 hover:border-primary/40 hover:shadow-md"
                }`}
                style={{ animationDelay: `${idx * 0.05}s` }}
              >
                <span className="text-base">{NICHE_ICONS[nicheKey] || "•"}</span>
                <span className="hidden sm:inline">{nicheKey}</span>
                <span className="sm:hidden text-xs">{nicheKey.substring(0, 3)}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Optimal Mix Card - Premium */}
        <div className="animate-fade-in-up stagger-2 rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/8 via-primary/5 to-primary/8 backdrop-blur-sm p-6 sm:p-8 shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300" />
          <div className="relative z-10">
            <div className="flex items-start justify-between mb-6 flex-col sm:flex-row gap-4">
              <div className="space-y-2">
                <h3 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-3">
                  <Zap className="h-6 w-6 text-primary animate-pulse" />
                  Optimal Mix for {selectedNiche}
                </h3>
                <p className="text-sm text-muted-foreground/80">
                  Perfectly balanced hashtag strategy: {OPTIMAL_MIX.trending} trending + {OPTIMAL_MIX.growing} growing + {OPTIMAL_MIX.longtail} long-tail
                </p>
              </div>
              <button
                onClick={copyOptimalMix}
                className={`px-5 py-2.5 rounded-xl font-semibold transition-all duration-200 flex items-center gap-2 whitespace-nowrap text-sm sm:text-base ${
                  copiedState === "optimal"
                    ? "bg-emerald-500/20 text-emerald-700 border border-emerald-400/30"
                    : "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground hover:shadow-lg hover:shadow-primary/30 border border-primary/50 active:scale-95"
                }`}
              >
                {copiedState === "optimal" ? (
                  <>
                    <Check className="h-4 w-4" />
                    Copied {OPTIMAL_MIX.total}
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copy Mix
                  </>
                )}
              </button>
            </div>

            {/* Visual Mix Bar */}
            <div className="space-y-3 mb-6">
              <div className="flex items-center gap-3">
                <div className="flex-1 h-3 rounded-full bg-border/20 overflow-hidden">
                  <div className="flex h-full">
                    <div className="h-full bg-rose-400" style={{ width: `${(OPTIMAL_MIX.trending / OPTIMAL_MIX.total) * 100}%` }} />
                    <div className="h-full bg-blue-400" style={{ width: `${(OPTIMAL_MIX.growing / OPTIMAL_MIX.total) * 100}%` }} />
                    <div className="h-full bg-emerald-400" style={{ width: `${(OPTIMAL_MIX.longtail / OPTIMAL_MIX.total) * 100}%` }} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-lg bg-rose-500/10 border border-rose-400/30 p-3 text-center">
                  <div className="text-2xl font-bold text-rose-600">{OPTIMAL_MIX.trending}</div>
                  <div className="text-xs text-rose-600/70 mt-1">Trending</div>
                </div>
                <div className="rounded-lg bg-blue-500/10 border border-blue-400/30 p-3 text-center">
                  <div className="text-2xl font-bold text-blue-600">{OPTIMAL_MIX.growing}</div>
                  <div className="text-xs text-blue-600/70 mt-1">Growing</div>
                </div>
                <div className="rounded-lg bg-emerald-500/10 border border-emerald-400/30 p-3 text-center">
                  <div className="text-2xl font-bold text-emerald-600">{OPTIMAL_MIX.longtail}</div>
                  <div className="text-xs text-emerald-600/70 mt-1">Long-tail</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Hashtags by Tier */}
        <div className="space-y-5">
          {/* Trending Hashtags */}
          <div className="animate-fade-in-up stagger-3 rounded-2xl border border-rose-400/30 bg-card/60 backdrop-blur-sm overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300">
            <div className="border-l-4 border-l-rose-400 p-6 sm:p-8 bg-gradient-to-r from-rose-500/5 to-transparent">
              <div className="flex items-center justify-between mb-6 flex-col sm:flex-row gap-4">
                <div className="w-full">
                  <h3 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-3 mb-1">
                    <span className="text-2xl animate-pulse">🔥</span>
                    Trending Hashtags
                    <span className="ml-auto text-sm font-normal text-muted-foreground bg-rose-500/10 px-3 py-1 rounded-full">
                      {niche.trending.length} tags
                    </span>
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground/70">High reach, high competition - perfect for discovery</p>
                </div>
                <button
                  onClick={() => copyToClipboard(niche.trending, "trending-all")}
                  className="px-4 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 text-sm font-medium transition-all duration-200 flex items-center gap-2 whitespace-nowrap border border-rose-400/30 hover:border-rose-400/50"
                >
                  <Copy className="h-4 w-4" />
                  Copy All
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {niche.trending.map((item, i) => (
                  <div
                    key={i}
                    onClick={() => copyToClipboard(item.tag, `trending-${i}`)}
                    className="hashtag-chip group cursor-pointer rounded-lg px-3 py-2 border border-rose-400/40 bg-rose-50/30 hover:bg-rose-100/40 hover:border-rose-400/60 transition-all duration-200 hover:shadow-md hover:scale-105 active:scale-95"
                    style={{ animationDelay: `${i * 0.03}s` }}
                  >
                    <p className="text-xs sm:text-sm font-medium text-rose-900 truncate">{item.tag}</p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-xs text-rose-700/60">High reach</span>
                      {copiedState === `trending-${i}` && (
                        <Check className="h-3 w-3 text-emerald-600 animate-pop-in" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Growing Hashtags */}
          <div className="animate-fade-in-up stagger-4 rounded-2xl border border-blue-400/30 bg-card/60 backdrop-blur-sm overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300">
            <div className="border-l-4 border-l-blue-400 p-6 sm:p-8 bg-gradient-to-r from-blue-500/5 to-transparent">
              <div className="flex items-center justify-between mb-6 flex-col sm:flex-row gap-4">
                <div className="w-full">
                  <h3 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-3 mb-1">
                    <TrendingUp className="h-6 w-6 text-blue-600" />
                    Growing Hashtags
                    <span className="ml-auto text-sm font-normal text-muted-foreground bg-blue-500/10 px-3 py-1 rounded-full">
                      {niche.growing.length} tags
                    </span>
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground/70">Sweet spot - balanced reach and engagement</p>
                </div>
                <button
                  onClick={() => copyToClipboard(niche.growing, "growing-all")}
                  className="px-4 py-2 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 text-sm font-medium transition-all duration-200 flex items-center gap-2 whitespace-nowrap border border-blue-400/30 hover:border-blue-400/50"
                >
                  <Copy className="h-4 w-4" />
                  Copy All
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {niche.growing.map((item, i) => (
                  <div
                    key={i}
                    onClick={() => copyToClipboard(item.tag, `growing-${i}`)}
                    className="hashtag-chip group cursor-pointer rounded-lg px-3 py-2 border border-blue-400/40 bg-blue-50/30 hover:bg-blue-100/40 hover:border-blue-400/60 transition-all duration-200 hover:shadow-md hover:scale-105 active:scale-95"
                    style={{ animationDelay: `${i * 0.03}s` }}
                  >
                    <p className="text-xs sm:text-sm font-medium text-blue-900 truncate">{item.tag}</p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-xs text-blue-700/60">Medium reach</span>
                      {copiedState === `growing-${i}` && (
                        <Check className="h-3 w-3 text-emerald-600 animate-pop-in" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Long-tail Hashtags */}
          <div className="animate-fade-in-up stagger-5 rounded-2xl border border-emerald-400/30 bg-card/60 backdrop-blur-sm overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300">
            <div className="border-l-4 border-l-emerald-400 p-6 sm:p-8 bg-gradient-to-r from-emerald-500/5 to-transparent">
              <div className="flex items-center justify-between mb-6 flex-col sm:flex-row gap-4">
                <div className="w-full">
                  <h3 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-3 mb-1">
                    <Target className="h-6 w-6 text-emerald-600" />
                    Long-tail Hashtags
                    <span className="ml-auto text-sm font-normal text-muted-foreground bg-emerald-500/10 px-3 py-1 rounded-full">
                      {niche.longtail.length} tags
                    </span>
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground/70">Niche targeting - lower competition, highly relevant audience</p>
                </div>
                <button
                  onClick={() => copyToClipboard(niche.longtail, "longtail-all")}
                  className="px-4 py-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 text-sm font-medium transition-all duration-200 flex items-center gap-2 whitespace-nowrap border border-emerald-400/30 hover:border-emerald-400/50"
                >
                  <Copy className="h-4 w-4" />
                  Copy All
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {niche.longtail.map((item, i) => (
                  <div
                    key={i}
                    onClick={() => copyToClipboard(item.tag, `longtail-${i}`)}
                    className="hashtag-chip group cursor-pointer rounded-lg px-3 py-2 border border-emerald-400/40 bg-emerald-50/30 hover:bg-emerald-100/40 hover:border-emerald-400/60 transition-all duration-200 hover:shadow-md hover:scale-105 active:scale-95"
                    style={{ animationDelay: `${i * 0.03}s` }}
                  >
                    <p className="text-xs sm:text-sm font-medium text-emerald-900 truncate">{item.tag}</p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-xs text-emerald-700/60">Low competition</span>
                      {copiedState === `longtail-${i}` && (
                        <Check className="h-3 w-3 text-emerald-600 animate-pop-in" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Pro Tips Section */}
        <div className="animate-slide-in-right rounded-2xl border border-amber-400/30 bg-gradient-to-r from-amber-50/40 to-transparent backdrop-blur-sm p-6 sm:p-8 shadow-lg">
          <h3 className="font-bold text-lg sm:text-xl text-foreground mb-4 flex items-center gap-3">
            <span className="text-2xl">💡</span>
            Pro Tips for {selectedNiche}
          </h3>
          <ul className="space-y-3">
            {niche.tips.map((tip, i) => (
              <li
                key={i}
                className="flex gap-3 text-sm sm:text-base text-muted-foreground/80 animate-fade-in-up"
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <span className="text-primary font-bold text-lg flex-shrink-0 mt-0.5">✨</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* CTA Footer */}
        <div className="animate-fade-in-up rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 backdrop-blur-sm p-6 sm:p-10 text-center shadow-lg hover:shadow-xl transition-all duration-300">
          <h3 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
            Ready to amplify your content?
          </h3>
          <p className="text-muted-foreground/80 text-sm sm:text-base max-w-xl mx-auto">
            Copy your hashtag mix above and paste it into your video caption for maximum reach, engagement, and discovery
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              onClick={copyOptimalMix}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-primary/80 text-primary-foreground font-semibold transition-all duration-200 hover:shadow-lg hover:shadow-primary/30 active:scale-95"
            >
              Copy Optimal Mix
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HashtagGenerator;
