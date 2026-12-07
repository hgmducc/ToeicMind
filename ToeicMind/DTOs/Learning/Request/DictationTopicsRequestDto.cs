using System.ComponentModel.DataAnnotations;

namespace ToeicMind.DTOs.Learning.Request;

public class DictationTopicsRequestDto
{
    [Range(1, 4)]
    public byte? PartNo { get; set; }
}
