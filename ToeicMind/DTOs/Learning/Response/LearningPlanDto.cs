namespace ToeicMind.DTOs.Learning.Response;

public class LearningPlanDto
{
    public LearnerProfileDto Profile { get; set; } = new();
    public PlacementStatusDto Placement { get; set; } = new();
    public ScoreEstimateDto Current { get; set; } = new();
    public List<SkillInsightDto> Skills { get; set; } = [];
    public List<PartInsightDto> Parts { get; set; } = [];
    public List<TopicInsightDto> WeakTopics { get; set; } = [];
    public List<TopicInsightDto> StrongTopics { get; set; } = [];
    public List<RecommendationDto> Recommendations { get; set; } = [];
    public int TodayMinutes { get; set; }
    public int AnsweredQuestions { get; set; }
    public DateTime GeneratedAt { get; set; }
}
