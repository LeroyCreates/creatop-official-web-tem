import { useState } from "react";
import { Copy, Check, Search } from "lucide-react";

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

  const allHashtags = [
    ...niche.trending,
    ...niche.growing,
    ...niche.longtail,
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
    <div className="space-y-4">
      {/* Keyword Input + Niche Selector */}
      <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
        <label className="block mb-4 text-lg font-semibold text-foreground">
          Step 1: Add Your Keywords
        </label>
        <div className="relative mb-6">
          <Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
          <input
            type="text"
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
            placeholder="e.g., fitness motivation, workout tips, gym life..."
            className="w-full pl-10 pr-4 py-3 rounded-lg border border-border/60 bg-muted text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition"
          />
        </div>

        <label className="block mb-3 text-lg font-semibold text-foreground">
          Step 2: Select Your Niche
        </label>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Object.keys(HASHTAG_DB).map((niche) => (
            <button
              key={niche}
              onClick={() => setSelectedNiche(niche as keyof typeof HASHTAG_DB)}
              className={`px-4 py-2 rounded-lg font-medium transition ${
                selectedNiche === niche
                  ? "bg-gradient-to-r from-primary to-primary-glow text-white shadow-lg"
                  : "bg-muted hover:bg-muted/80 text-foreground border border-border/60"
              }`}
            >
              {niche}
            </button>
          ))}
        </div>
      </div>

      {/* Optimal Mix Panel */}
      <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 to-primary-glow/5 p-6 shadow-sm">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-foreground mb-1">
              Recommended Mix for {selectedNiche}
            </h3>
            <p className="text-sm text-muted-foreground">
              {OPTIMAL_MIX.trending} trending + {OPTIMAL_MIX.growing} growing + {OPTIMAL_MIX.longtail} long-tail = {OPTIMAL_MIX.total} optimal hashtags
            </p>
          </div>
          <button
            onClick={copyOptimalMix}
            className={`px-4 py-2 rounded-lg font-semibold transition flex items-center gap-2 whitespace-nowrap ${
              copiedState === "optimal"
                ? "bg-green-500/20 text-green-700"
                : "bg-primary text-white hover:bg-primary-glow"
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
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-2xl">🔥</span>
            <span className="text-foreground font-medium">{OPTIMAL_MIX.trending} Trending</span>
            <span className="text-xs text-muted-foreground ml-auto">Max reach, high competition</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-2xl">📈</span>
            <span className="text-foreground font-medium">{OPTIMAL_MIX.growing} Growing</span>
            <span className="text-xs text-muted-foreground ml-auto">Balanced reach & engagement</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-2xl">🎯</span>
            <span className="text-foreground font-medium">{OPTIMAL_MIX.longtail} Long-tail</span>
            <span className="text-xs text-muted-foreground ml-auto">Targeted, lower competition</span>
          </div>
        </div>
      </div>

      {/* Hashtags by Tier */}
      <div className="space-y-6">
        {/* Trending Hashtags */}
        <div className="rounded-2xl border border-red-200/40 bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                🔥 Trending Hashtags
              </h3>
              <p className="text-xs text-muted-foreground mt-1">High reach, high competition</p>
            </div>
            <button
              onClick={() => copyToClipboard(niche.trending, "trending-all")}
              className="px-3 py-1 rounded-lg bg-muted hover:bg-muted/80 text-foreground text-sm font-medium transition flex items-center gap-2"
            >
              <Copy className="h-4 w-4" />
              Copy All
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {niche.trending.map((item, i) => (
              <div
                key={i}
                onClick={() => copyToClipboard(item.tag, `trending-${i}`)}
                className="group cursor-pointer rounded-lg border border-red-200/60 bg-red-50/40 p-3 transition hover:border-red-400 hover:bg-red-100/50"
              >
                <p className="text-sm font-medium text-red-900 truncate">{item.tag}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs text-red-700/70">High reach</span>
                  {copiedState === `trending-${i}` && <Check className="h-3 w-3 text-green-600" />}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Growing Hashtags */}
        <div className="rounded-2xl border border-blue-200/40 bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                📈 Growing Hashtags
              </h3>
              <p className="text-xs text-muted-foreground mt-1">Balanced reach and engagement</p>
            </div>
            <button
              onClick={() => copyToClipboard(niche.growing, "growing-all")}
              className="px-3 py-1 rounded-lg bg-muted hover:bg-muted/80 text-foreground text-sm font-medium transition flex items-center gap-2"
            >
              <Copy className="h-4 w-4" />
              Copy All
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {niche.growing.map((item, i) => (
              <div
                key={i}
                onClick={() => copyToClipboard(item.tag, `growing-${i}`)}
                className="group cursor-pointer rounded-lg border border-blue-200/60 bg-blue-50/40 p-3 transition hover:border-blue-400 hover:bg-blue-100/50"
              >
                <p className="text-sm font-medium text-blue-900 truncate">{item.tag}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs text-blue-700/70">Medium reach</span>
                  {copiedState === `growing-${i}` && <Check className="h-3 w-3 text-green-600" />}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Long-tail Hashtags */}
        <div className="rounded-2xl border border-green-200/40 bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                🎯 Long-tail Hashtags
              </h3>
              <p className="text-xs text-muted-foreground mt-1">Targeted audience, lower competition</p>
            </div>
            <button
              onClick={() => copyToClipboard(niche.longtail, "longtail-all")}
              className="px-3 py-1 rounded-lg bg-muted hover:bg-muted/80 text-foreground text-sm font-medium transition flex items-center gap-2"
            >
              <Copy className="h-4 w-4" />
              Copy All
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {niche.longtail.map((item, i) => (
              <div
                key={i}
                onClick={() => copyToClipboard(item.tag, `longtail-${i}`)}
                className="group cursor-pointer rounded-lg border border-green-200/60 bg-green-50/40 p-3 transition hover:border-green-400 hover:bg-green-100/50"
              >
                <p className="text-sm font-medium text-green-900 truncate">{item.tag}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs text-green-700/70">Low competition</span>
                  {copiedState === `longtail-${i}` && <Check className="h-3 w-3 text-green-600" />}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Strategy Tips */}
      <div className="rounded-2xl border border-border/60 bg-card p-6">
        <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
          <span>💡</span> Pro Tips for {selectedNiche}
        </h3>
        <ul className="space-y-2 text-sm text-muted-foreground">
          {niche.tips.map((tip, i) => (
            <li key={i} className="flex gap-2">
              <span className="text-primary font-bold flex-shrink-0">✓</span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* CTA Footer */}
      <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-primary/5 to-primary-glow/5 p-6 sm:p-8 text-center">
        <h3 className="text-lg font-semibold text-foreground mb-2">
          Ready to create content?
        </h3>
        <p className="text-muted-foreground text-sm">
          Copy these hashtags and paste them into your video caption for maximum reach
        </p>
      </div>
    </div>
  );
};

export default HashtagGenerator;