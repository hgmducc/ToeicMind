using ToeicMind.Data;
using ToeicMind.Models.Exams;

namespace ToeicMind.Repositories.Exams;

// CHG-015: một "họ" nội dung gồm nhóm gốc (OriginGroupId = NULL) và các nhóm chép từ nó sang đề khác.
// Ngân hàng câu hỏi, luyện theo Part, Nghe chép… chỉ lấy một nhóm đại diện mỗi họ để không lặp câu.
public static class ContentFamily
{
    // Đại diện trong tập đang xét: nhóm gốc nếu còn trong tập; không thì bản sao có GroupId nhỏ nhất (chép sớm nhất)
    // còn trong tập. Tính lại mỗi lần đọc nên đề gốc xuất bản lại thì nhóm gốc tự làm đại diện trở lại.
    public static IQueryable<QuestionGroup> Representatives(IQueryable<QuestionGroup> pool) =>
        pool.Where(g =>
            g.OriginGroupId == null
            || (
                !pool.Any(r => r.GroupId == g.OriginGroupId)
                && !pool.Any(s => s.OriginGroupId == g.OriginGroupId && s.GroupId < g.GroupId)
            )
        );

    // Như trên nhưng tính riêng trong từng bộ đề: khớp ngân hàng khi lọc theo một bộ đề (bản sao có nhóm gốc ở bộ đề
    // khác vẫn là đại diện trong bộ đề của nó).
    public static IQueryable<QuestionGroup> SetRepresentatives(IQueryable<QuestionGroup> pool) =>
        pool.Where(g =>
            g.OriginGroupId == null
            || (
                !pool.Any(r => r.GroupId == g.OriginGroupId && r.Exam.ExamSetId == g.Exam.ExamSetId)
                && !pool.Any(s =>
                    s.OriginGroupId == g.OriginGroupId && s.GroupId < g.GroupId && s.Exam.ExamSetId == g.Exam.ExamSetId
                )
            )
        );

    // Câu kèm khóa tiến độ: tiến độ học của cả họ ghi vào câu cùng vị trí ở nhóm gốc ban đầu (vị trí = số câu trừ
    // thứ tự nhóm, vì các câu trong nhóm liên tiếp). Nhóm gốc đã xóa vẫn dùng được: ưu tiên câu còn hiệu lực, rồi
    // câu bị xóa muộn nhất (cùng lúc với nhóm).
    public static IQueryable<FamilyQuestion> WithProgressKey(AppDbContext db, IQueryable<Question> questions) =>
        questions.Select(q => new FamilyQuestion
        {
            QuestionId = q.QuestionId,
            GroupId = q.GroupId,
            PartNo = q.Group.PartNo,
            CategoryId = q.Group.CategoryId,
            LevelNo = q.LevelNo,
            IsVip =
                (q.Group.PartNo <= 4 ? q.Group.Exam.ExamSet.ListeningAccess : q.Group.Exam.ExamSet.ReadingAccess)
                == Access.Vip,
            ProgressKey =
                q.Group.OriginGroupId == null
                    ? q.QuestionId
                    : db.Questions.Where(r =>
                            r.GroupId == q.Group.OriginGroupId
                            && r.QuestionNo - r.Group.GroupOrder == q.QuestionNo - q.Group.GroupOrder
                        )
                        .OrderBy(r => r.IsDeleted)
                        .ThenByDescending(r => r.DeletedAt)
                        .ThenByDescending(r => r.QuestionId)
                        .Select(r => (int?)r.QuestionId)
                        .FirstOrDefault()
                        ?? q.QuestionId,
        });
}

public class FamilyQuestion
{
    public int QuestionId { get; set; }
    public int GroupId { get; set; }
    public byte PartNo { get; set; }
    public int CategoryId { get; set; }
    public byte? LevelNo { get; set; }
    public bool IsVip { get; set; }
    public int ProgressKey { get; set; }
}
