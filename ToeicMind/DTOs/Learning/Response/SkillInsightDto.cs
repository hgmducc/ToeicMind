namespace ToeicMind.DTOs.Learning.Response;

// Phân tích từng kỹ năng Nghe/Đọc
public class SkillInsightDto
{
    public string Skill { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public int? EstimatedScaled { get; set; }
    public string? Source { get; set; }
    public int? TargetScaled { get; set; }
    public int? Gap { get; set; }
    public LevelInfoDto? Level { get; set; }
    public LevelInfoDto? PracticeLevel { get; set; }
    public int Answered { get; set; }
    public int Correct { get; set; }
    public double? AccuracyPercent { get; set; }
    public bool IsFocus { get; set; }
}
