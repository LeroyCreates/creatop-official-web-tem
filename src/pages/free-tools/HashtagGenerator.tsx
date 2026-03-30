import { useState } from "react";
import { Hash, Copy, Check } from "lucide-react";

const HASHTAG_DB = {
  Beauty: {
    trending: [
      "#MakeupTutorial",
      "#BeautyHacks",
      "#GlowUp",
      "#BeautyTips",
      "#SkinCareRoutine",
      "#MakeupArtist",
    ],
    medium: [
      "#BeautyBlogger",
      "#MakeupLook",
      "#BeautyJunkie",
      "#GlowingSkin",
      "#BeautySecrets",
      "#MakeupGoals",
    ],
    niche: [
      "#K-BeautyTips",
      "#MinimalistMakeup",
      "#CleanBeauty",
      "#VeganBeauty",
      "#SustainableBeauty",
      "#MicroTrendingBeauty",
    ],
  },
  Fashion: {
    trending: [
      "#FashionTrend",
      "#OutfitOfTheDay",
      "#StyleInspo",
      "#FashionHaul",
      "#FashionTips",
      "#LookBook",
    ],
    medium: [
      "#FashionBlogger",
      "#StreetStyle",
      "#FashionGoals",
      "#StyleGuide",
      "#OutfitInspo",
      "#FashionForward",
    ],
    niche: [
      "#VintageStyle",
      "#SustainableFashion",
      "#MinimalistFashion",
      "#Y2KStyle",
      "#BodyPositiveFashion",
      "#ThriftedStyle",
    ],
  },
  Food: {
    trending: [
      "#FoodTok",
      "#Foodie",
      "#RecipeIdeas",
      "#CookingVideo",
      "#FoodHacks",
      "#EasyRecipes",
    ],
    medium: [
      "#HomeMade",
      "#FoodBlog",
      "#FoodPhotography",
      "#CookAtHome",
      "#FoodInspo",
      "#RecipeVideo",
    ],
    niche: [
      "#HealthyEating",
      "#VeganRecipes",
      "#BudgetMeals",
      "#QuickRecipes",
      "#CulinaryArt",
      "#FarmToTable",
    ],
  },
  Fitness: {
    trending: [
      "#Fitness",
      "#WorkoutMotivation",
      "#GymLife",
      "#Abs",
      "#Transformation",
      "#FitnessGoals",
    ],
    medium: [
      "#Workout",
      "#ExerciseTips",
      "#HealthyLifestyle",
      "#FitnessTips",
      "#WorkoutRoutine",
      "#FitnessJourney",
    ],
    niche: [
      "#HomeWorkout",
      "#HIIT",
      "#YogaLife",
      "#PilatesClass",
      "#CalisthenicStrength",
      "#RunningGoals",
    ],
  },
  Tech: {
    trending: [
      "#TechTok",
      "#Technology",
      "#GadgetReview",
      "#TechNews",
      "#Innovation",
      "#TechTrends",
    ],
    medium: [
      "#GadgetTech",
      "#AppReview",
      "#SmartHome",
      "#TechTips",
      "#CyberSecurity",
      "#AI",
    ],
    niche: [
      "#Coding",
      "#WebDevelopment",
      "#StartupLife",
      "#ProductLaunch",
      "#EdTech",
      "#BlockchainTech",
    ],
  },
  Gaming: {
    trending: [
      "#GamingTok",
      "#Gaming",
      "#Esports",
      "#GamersOfTikTok",
      "#GamingSetup",
      "#ProGamer",
    ],
    medium: [
      "#GamePlay",
      "#GamingCommunity",
      "#GameReview",
      "#GamingMoments",
      "#LevelUp",
      "#StreamerLife",
    ],
    niche: [
      "#IndieGames",
      "#Minecraft",
      "#RobloxGamer",
      "#RetroGaming",
      "#SpeedRunner",
      "#GamingTutorial",
    ],
  },
  Travel: {
    trending: [
      "#TravelTok",
      "#Travel",
      "#Adventure",
      "#Wanderlust",
      "#DestinationGuide",
      "#ExploreMore",
    ],
    medium: [
      "#TravelBlogger",
      "#TravelTips",
      "#TravelVlog",
      "#HiddenGems",
      "#TravelInspo",
      "#BucketList",
    ],
    niche: [
      "#SoloTravel",
      "#BudgetTravel",
      "#EcoTourism",
      "#DigitalNomad",
      "#CulturalTravel",
      "#AdventureSeeker",
    ],
  },
  Education: {
    trending: [
      "#Learning",
      "#Education",
      "#StudyTips",
      "#StudentLife",
      "#SkillsDevelopment",
      "#MindsetGrowth",
    ],
    medium: [
      "#EducationContent",
      "#TeachOnline",
      "#LearningJourney",
      "#OnlineCourse",
      "#TutorialVideo",
      "#LanguageLearning",
    ],
    niche: [
      "#ACEYourExams",
      "#HistoryLesson",
      "#ScienceFacts",
      "#CodingTutorial",
      "#MathHelp",
      "#PhotogrammetryStudy",
    ],
  },
  Business: {
    trending: [
      "#Entrepreneur",
      "#BusinessTips",
      "#EntrepreneurLife",
      "#MakeMoneyOnline",
      "#BusinessGrowth",
      "#SuccessMindset",
    ],
    medium: [
      "#SmallBusiness",
      "#BusinessAdvice",
      "#SideHustle",
      "#OnlineBusiness",
      "#CareerTips",
      "#NetworkingTips",
    ],
    niche: [
      "#SoloPreneur",
      "#FreelanceLife",
      "#DigitalMarketing",
      "#StartupTips",
      "#ProductiveTips",
      "#LeadershipSkills",
    ],
  },
  Comedy: {
    trending: [
      "#Comedy",
      "#Funny",
      "#ComedySketch",
      "#Laugh",
      "#FunnyVideos",
      "#Relatable",
    ],
    medium: [
      "#ComedyAct",
      "#Comedian",
      "#Prank",
      "#Meme",
      "#FunnyContent",
      "#ComedyGold",
    ],
    niche: [
      "#DarkHumor",
      "#SituationalComedy",
      "#WordPlay",
      "#PhysicalComedy",
      "#SatireComedy",
      "#StandUpComedy",
    ],
  },
  Pets: {
    trending: [
      "#PetTok",
      "#Pets",
      "#DogMom",
      "#CatLife",
      "#DogLife",
      "#AnimalLovers",
    ],
    medium: [
      "#PetCare",
      "#DogTraining",
      "#AnimalShortcuts",
      "#PetTricks",
      "#CutePets",
      "#PetLife",
    ],
    niche: [
      "#RescuePets",
      "#ExoticPets",
      "#BirdLover",
      "#AquariumLife",
      "#FelineBehavior",
      "#ServiceDog",
    ],
  },
};

const HashtagGenerator = () => {
  const [selectedNiche, setSelectedNiche] = useState<keyof typeof HASHTAG_DB>("Beauty");
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const niche = HASHTAG_DB[selectedNiche];
  const allHashtags = [
    ...niche.trending,
    ...niche.medium,
    ...niche.niche,
  ];

  const hashtagsWithMeta = [
    ...niche.trending.map((tag) => ({ tag, popularity: "🔥 Hot", type: "trending" })),
    ...niche.medium.map((tag) => ({ tag, popularity: "📈 Growing", type: "medium" })),
    ...niche.niche.map((tag) => ({ tag, popularity: "🎯 Niche", type: "niche" })),
  ];

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const copyAllHashtags = () => {
    const combined = allHashtags.join(" ");
    navigator.clipboard.writeText(combined);
    setCopiedIndex(-1);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const copyByType = (type: string) => {
    const filtered = hashtagsWithMeta
      .filter((h) => h.type === type)
      .map((h) => h.tag)
      .join(" ");
    navigator.clipboard.writeText(filtered);
    setCopiedIndex(999);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="min-h-screen bg-background px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="mb-4 flex justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-glow text-white shadow-lg">
              <Hash className="h-7 w-7" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-foreground sm:text-4xl">
            TikTok Hashtag Generator
          </h1>
          <p className="mt-2 text-muted-foreground">
            Get optimized hashtag combinations for your niche
          </p>
        </div>

        {/* Niche Selector */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <label className="block mb-4 text-lg font-semibold text-foreground">
            Select Your Niche
          </label>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {Object.keys(HASHTAG_DB).map((niche) => (
              <button
                key={niche}
                onClick={() => setSelectedNiche(niche as keyof typeof HASHTAG_DB)}
                className={`px-4 py-2 rounded-lg font-medium transition ${
                  selectedNiche === niche
                    ? "bg-gradient-to-r from-primary to-primary-glow text-white shadow-lg"
                    : "bg-muted hover:bg-muted/80 text-foreground border border-border"
                }`}
              >
                {niche}
              </button>
            ))}
          </div>
        </div>

        {/* Strategy Info */}
        <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/5 to-primary-glow/5 p-6">
          <h3 className="font-semibold text-foreground mb-3">Hashtag Strategy for {selectedNiche}</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>• <strong>🔥 Hot (Trending):</strong> High volume, competitive. Use for reach.</li>
            <li>• <strong>📈 Growing (Medium):</strong> Balanced volume. Mix with hot tags.</li>
            <li>• <strong>🎯 Niche (Long-tail):</strong> Lower volume, highly targeted. Essential for engagement.</li>
          </ul>
        </div>

        {/* Hashtags Grid */}
        <div className="space-y-6">
          {/* Hot Hashtags */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                🔥 Hot Hashtags (High Volume)
              </h3>
              <button
                onClick={() => copyByType("trending")}
                className="px-3 py-1 rounded-lg bg-muted hover:bg-muted/80 text-foreground text-sm font-medium transition flex items-center gap-2"
              >
                <Copy className="h-4 w-4" />
                Copy All
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {niche.trending.map((tag, i) => (
                <div
                  key={i}
                  onClick={() => copyToClipboard(tag, i)}
                  className="group cursor-pointer rounded-lg border border-red-200 bg-red-50 p-3 transition hover:border-red-400 hover:bg-red-100"
                >
                  <p className="text-sm font-medium text-red-900 truncate">{tag}</p>
                  <p className="text-xs text-red-700 mt-1">
                    {copiedIndex === i ? "Copied!" : "Click to copy"}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Growing Hashtags */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                📈 Growing Hashtags (Medium Volume)
              </h3>
              <button
                onClick={() => copyByType("medium")}
                className="px-3 py-1 rounded-lg bg-muted hover:bg-muted/80 text-foreground text-sm font-medium transition flex items-center gap-2"
              >
                <Copy className="h-4 w-4" />
                Copy All
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {niche.medium.map((tag, i) => {
                const actualIndex = niche.trending.length + i;
                return (
                  <div
                    key={i}
                    onClick={() => copyToClipboard(tag, actualIndex)}
                    className="group cursor-pointer rounded-lg border border-blue-200 bg-blue-50 p-3 transition hover:border-blue-400 hover:bg-blue-100"
                  >
                    <p className="text-sm font-medium text-blue-900 truncate">{tag}</p>
                    <p className="text-xs text-blue-700 mt-1">
                      {copiedIndex === actualIndex ? "Copied!" : "Click to copy"}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Niche Hashtags */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                🎯 Niche Hashtags (Long-tail)
              </h3>
              <button
                onClick={() => copyByType("niche")}
                className="px-3 py-1 rounded-lg bg-muted hover:bg-muted/80 text-foreground text-sm font-medium transition flex items-center gap-2"
              >
                <Copy className="h-4 w-4" />
                Copy All
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {niche.niche.map((tag, i) => {
                const actualIndex = niche.trending.length + niche.medium.length + i;
                return (
                  <div
                    key={i}
                    onClick={() => copyToClipboard(tag, actualIndex)}
                    className="group cursor-pointer rounded-lg border border-green-200 bg-green-50 p-3 transition hover:border-green-400 hover:bg-green-100"
                  >
                    <p className="text-sm font-medium text-green-900 truncate">{tag}</p>
                    <p className="text-xs text-green-700 mt-1">
                      {copiedIndex === actualIndex ? "Copied!" : "Click to copy"}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Copy All Button */}
        <button
          onClick={copyAllHashtags}
          className="w-full px-6 py-3 rounded-lg bg-gradient-to-r from-primary to-primary-glow text-white font-semibold hover:shadow-lg hover:shadow-primary/20 transition flex items-center justify-center gap-2"
        >
          {copiedIndex === -1 ? (
            <>
              <Check className="h-5 w-5" />
              Copied All {allHashtags.length} Hashtags!
            </>
          ) : (
            <>
              <Copy className="h-5 w-5" />
              Copy All {allHashtags.length} Hashtags
            </>
          )}
        </button>

        {/* Tips */}
        <div className="rounded-2xl border border-border bg-card p-6">
          <h3 className="font-semibold text-foreground mb-3">Pro Tips</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>✓ Mix 3-4 hot hashtags + 3 growing + 3 niche for best results</li>
            <li>✓ Add hashtags in your caption and use 5-10 hashtags per video</li>
            <li>✓ Test different combinations to see which performs best</li>
            <li>✓ Avoid hashtag spamming; TikTok algorithm penalizes it</li>
            <li>✓ Monitor your analytics to see which hashtags drive engagement</li>
          </ul>
        </div>

        {/* CTA Footer */}
        <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/5 to-primary-glow/5 p-6 sm:p-8 text-center">
          <h3 className="text-lg font-semibold text-foreground mb-2">
            Want AI-powered script generation?
          </h3>
          <p className="text-muted-foreground">
            Our Script Generator auto-includes optimized hashtags →
          </p>
        </div>
      </div>
    </div>
  );
};

export default HashtagGenerator;
