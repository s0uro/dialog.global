using System.Net;
using GlucoTrack.Application.Abstractions;
using GlucoTrack.Application.Identity;

namespace GlucoTrack.Infrastructure.Email;

/// <summary>Plain, accessible account emails in English and Greek.</summary>
internal sealed class AccountEmailComposer : IAccountEmailComposer
{
    private sealed record Template(string Subject, string Heading, string Body, string? Action, string Footer);

    private static readonly Dictionary<(AccountEmailKind, string), Template> Templates = new()
    {
        [(AccountEmailKind.ConfirmEmail, "en")] = new(
            "Confirm your GlucoTrack email address",
            "Welcome to GlucoTrack",
            "Please confirm your email address to activate your account. The link expires in 24 hours.",
            "Confirm email address",
            "If you did not create a GlucoTrack account, you can ignore this email."),
        [(AccountEmailKind.ConfirmEmail, "el")] = new(
            "Επιβεβαιώστε το email σας στο GlucoTrack",
            "Καλώς ήρθατε στο GlucoTrack",
            "Επιβεβαιώστε τη διεύθυνση email σας για να ενεργοποιήσετε τον λογαριασμό σας. Ο σύνδεσμος λήγει σε 24 ώρες.",
            "Επιβεβαίωση email",
            "Αν δεν δημιουργήσατε λογαριασμό στο GlucoTrack, αγνοήστε αυτό το μήνυμα."),
        [(AccountEmailKind.ResetPassword, "en")] = new(
            "Reset your GlucoTrack password",
            "Password reset",
            "We received a request to reset your password. The link expires in 24 hours and can be used once.",
            "Choose a new password",
            "If you did not request this, you can ignore this email; your password will not change."),
        [(AccountEmailKind.ResetPassword, "el")] = new(
            "Επαναφορά κωδικού πρόσβασης GlucoTrack",
            "Επαναφορά κωδικού",
            "Λάβαμε αίτημα επαναφοράς του κωδικού σας. Ο σύνδεσμος λήγει σε 24 ώρες και χρησιμοποιείται μία φορά.",
            "Ορισμός νέου κωδικού",
            "Αν δεν το ζητήσατε εσείς, αγνοήστε αυτό το μήνυμα· ο κωδικός σας δεν θα αλλάξει."),
        [(AccountEmailKind.AlreadyRegistered, "en")] = new(
            "Someone tried to register with your email",
            "You already have an account",
            "Someone tried to create a GlucoTrack account with this email address, which is already registered. You can sign in or reset your password.",
            "Reset password",
            "If this was not you, no action is needed."),
        [(AccountEmailKind.AlreadyRegistered, "el")] = new(
            "Απόπειρα εγγραφής με το email σας",
            "Έχετε ήδη λογαριασμό",
            "Κάποιος προσπάθησε να δημιουργήσει λογαριασμό GlucoTrack με αυτή τη διεύθυνση email, η οποία είναι ήδη εγγεγραμμένη. Μπορείτε να συνδεθείτε ή να επαναφέρετε τον κωδικό σας.",
            "Επαναφορά κωδικού",
            "Αν δεν ήσασταν εσείς, δεν χρειάζεται καμία ενέργεια."),
        [(AccountEmailKind.AccountDeleted, "en")] = new(
            "Your GlucoTrack account was deleted",
            "Account deleted",
            "Your GlucoTrack account and the health information stored in it have been deleted.",
            null,
            "If you did not request this, contact us immediately."),
        [(AccountEmailKind.AccountDeleted, "el")] = new(
            "Ο λογαριασμός σας στο GlucoTrack διαγράφηκε",
            "Ο λογαριασμός διαγράφηκε",
            "Ο λογαριασμός σας στο GlucoTrack και οι πληροφορίες υγείας που περιείχε έχουν διαγραφεί.",
            null,
            "Αν δεν το ζητήσατε εσείς, επικοινωνήστε μαζί μας αμέσως."),
    };

    public EmailMessage Compose(AccountEmailKind kind, string recipient, string language, Uri? link)
    {
        var lang = language == "el" ? "el" : "en";
        var t = Templates[(kind, lang)];

        var text = $"{t.Heading}\n\n{t.Body}\n\n" +
            (link is not null && t.Action is not null ? $"{t.Action}: {link}\n\n" : string.Empty) +
            $"{t.Footer}\n\n— GlucoTrack";

        var button = link is not null && t.Action is not null
            ? $"<p><a href=\"{WebUtility.HtmlEncode(link.ToString())}\" style=\"display:inline-block;background:#16324F;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600\">{WebUtility.HtmlEncode(t.Action)}</a></p>" +
              $"<p style=\"font-size:13px;color:#52606D\">{WebUtility.HtmlEncode(link.ToString())}</p>"
            : string.Empty;

        var html =
            $"<!doctype html><html lang=\"{lang}\"><body style=\"font-family:Inter,Segoe UI,Arial,sans-serif;color:#263746;background:#F4F7FA;padding:24px\">" +
            "<div style=\"max-width:560px;margin:auto;background:#ffffff;border:1px solid #D5DDE5;border-radius:12px;padding:28px\">" +
            $"<p style=\"font-weight:700;color:#16324F;font-size:18px;margin:0 0 16px\">GlucoTrack</p>" +
            $"<h1 style=\"font-size:22px;color:#16324F;margin:0 0 12px\">{WebUtility.HtmlEncode(t.Heading)}</h1>" +
            $"<p style=\"line-height:1.5\">{WebUtility.HtmlEncode(t.Body)}</p>{button}" +
            $"<p style=\"font-size:13px;color:#52606D;line-height:1.5\">{WebUtility.HtmlEncode(t.Footer)}</p>" +
            "</div></body></html>";

        return new EmailMessage(recipient, t.Subject, text, html);
    }
}
