using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ToeicMind.DTOs.Exams.Request;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class SaveGroupRequestDto
{
    [Range(1, 7)]
    public byte PartNo { get; set; }

    [Range(1, 200)]
    public short? GroupOrder { get; set; }

    [Range(1, int.MaxValue)]
    public int CategoryId { get; set; }

    [Range(1, 4)]
    public byte? GroupLevelNo { get; set; }

    [MaxLength(200000)]
    public string? PassageHtml { get; set; }

    [MaxLength(50000)]
    public string? TranscriptEn { get; set; }

    [MaxLength(50000)]
    public string? TranslationVi { get; set; }

    [Required, MaxLength(5)]
    public List<int> SpecialTagIds { get; set; } = [];

    [Required, MaxLength(5)]
    public List<SaveQuestionRequestDto> Questions { get; set; } = [];

    [MaxLength(500)]
    public List<SaveAudioSegmentRequestDto>? AudioSegments { get; set; }

    // CHG-015: nhóm ngân hàng mà nhóm này được chép từ (nhóm mới lấy từ ngân hàng hoặc đổi sang cụm khác). Bỏ trống =
    // giữ liên kết đang có. Máy chủ luôn lưu nhóm gốc ban đầu của họ nội dung.
    [Range(1, int.MaxValue)]
    public int? OriginGroupId { get; set; }

    // Tách nhóm khỏi họ nội dung: từ nay sửa nhóm này không làm đổi nhóm ở đề khác (và ngược lại).
    public bool DetachOrigin { get; set; }
}
