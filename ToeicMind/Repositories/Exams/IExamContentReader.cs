using ToeicMind.DTOs.Exams.Request;
using ToeicMind.DTOs.Exams.Response;

namespace ToeicMind.Repositories.Exams;

// Chỉ đọc, truy vấn phẳng cho nhanh
public interface IExamContentReader
{
    // Các nhóm của một đề (có thể giới hạn một Part), sắp theo GroupOrder; bỏ qua dữ liệu đã xóa mềm.
    Task<List<QuestionGroupDto>> ReadByExamAsync(int examId, byte? partNo);

    // Các nhóm theo danh sách ID (ngân hàng câu hỏi, xem lại bài). includeDeleted = true vẫn trả câu đã xóa mềm để xem
    // lại bài cũ (BR-17).
    Task<List<QuestionGroupDto>> ReadByGroupIdsAsync(IReadOnlyCollection<int> groupIds, bool includeDeleted);

    // Ngân hàng câu hỏi để Admin soạn đề: mỗi dòng một nhóm (cụm Part 3, 4, 6, 7 đi nguyên cụm), kèm số câu gốc và
    // tình trạng media.
    Task<ExamPageDto<QuestionBankGroupDto>> ReadBankAsync(QuestionBankRequestDto query);
    Task<List<QuestionBankSourceDto>> ReadBankSourcesAsync(QuestionBankSourceRequestDto query);

    // Bản "vào thi" tối giản của một Part: chữ, đáp án (không có đáp án đúng/giải thích/transcript) và khóa media chưa
    // ký. Không gồm clip cắt.
    Task<List<PlayGroupSource>> ReadPlayAsync(int examId, byte partNo);

    // Giống ReadPlayAsync nhưng theo danh sách nhóm (học theo ngân hàng câu hỏi, có thể thuộc nhiều đề).
    Task<List<PlayGroupSource>> ReadPlayByGroupIdsAsync(IReadOnlyCollection<int> groupIds);

    // Dàn ý rất nhẹ của đề (không có chữ): mỗi nhóm một dòng, kèm số câu và có audio/hình.
    Task<List<OutlineRow>> ReadOutlineAsync(int examId);

    // Hướng dẫn hiệu lực của đề: bản riêng của đề được ưu tiên hơn bản mặc định; kèm media.
    Task<List<ExamDirectionDto>> ReadDirectionsAsync(int examId);
}

public record OutlineRow(byte PartNo, GroupOutlineDto Group);

// Media chưa ký URL, Service sẽ ký
public record PlayGroupSource(PlayGroupDto Group, List<PlayMediaSource> Media);

public record PlayMediaSource(
    int MediaId,
    int? ClipId,
    short ClipSeq,
    string MediaType,
    string? AltText,
    byte SortOrder,
    string StorageKey
);
