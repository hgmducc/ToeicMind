namespace ToeicMind.DTOs.Learning.Response;

public class DictationLevelDto
{
    public byte LevelNo { get; set; }
    public string Name { get; set; } = string.Empty;
    public int ItemCount { get; set; }
    public int ClipCount { get; set; }
}
