using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace ToeicMind.Controllers;

// Database thiếu bảng lịch sử VIP → trả 503
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public sealed class VipHistorySchemaFilterAttribute : ExceptionFilterAttribute
{
    public override void OnException(ExceptionContext context)
    {
        var sql =
            context.Exception as SqlException
            ?? (context.Exception as DbUpdateException)?.InnerException as SqlException
            ?? context.Exception.InnerException as SqlException;
        if (
            sql is not { Number: 207 or 208 }
            || !sql.Message.Contains("VipHistory", StringComparison.OrdinalIgnoreCase)
        )
        {
            return;
        }

        context.Result = ApiErrors.Result(context.HttpContext, "VIP_HISTORY_SCHEMA_MISSING");
        context.ExceptionHandled = true;
    }
}
