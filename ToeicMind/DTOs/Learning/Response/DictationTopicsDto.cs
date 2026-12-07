namespace ToeicMind.DTOs.Learning.Response;

public class DictationTopicsDto
{
    public byte? PartNo { get; set; }
    public List<DictationCategoryDto> Categories { get; set; } = [];
    public List<DictationLevelDto> Levels { get; set; } = [];
    public List<DictationTagDto> SpecialTags { get; set; } = [];
}
