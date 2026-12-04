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
            "Confirm your DIALOG email address",
            "Welcome to DIALOG",
            "Please confirm your email address to activate your account. The link expires in 24 hours.",
            "Confirm email address",
            "If you did not create a DIALOG account, you can ignore this email."),
        [(AccountEmailKind.ConfirmEmail, "el")] = new(
            "Επιβεβαιώστε το email σας στο DIALOG",
            "Καλώς ήρθατε στο DIALOG",
            "Επιβεβαιώστε τη διεύθυνση email σας για να ενεργοποιήσετε τον λογαριασμό σας. Ο σύνδεσμος λήγει σε 24 ώρες.",
            "Επιβεβαίωση email",
            "Αν δεν δημιουργήσατε λογαριασμό στο DIALOG, αγνοήστε αυτό το μήνυμα."),
        [(AccountEmailKind.ResetPassword, "en")] = new(
            "Reset your DIALOG password",
            "Password reset",
            "We received a request to reset your password. The link expires in 24 hours and can be used once.",
            "Choose a new password",
            "If you did not request this, you can ignore this email; your password will not change."),
        [(AccountEmailKind.ResetPassword, "el")] = new(
            "Επαναφορά κωδικού πρόσβασης DIALOG",
            "Επαναφορά κωδικού",
            "Λάβαμε αίτημα επαναφοράς του κωδικού σας. Ο σύνδεσμος λήγει σε 24 ώρες και χρησιμοποιείται μία φορά.",
            "Ορισμός νέου κωδικού",
            "Αν δεν το ζητήσατε εσείς, αγνοήστε αυτό το μήνυμα· ο κωδικός σας δεν θα αλλάξει."),
        [(AccountEmailKind.AlreadyRegistered, "en")] = new(
            "Someone tried to register with your email",
            "You already have an account",
            "Someone tried to create a DIALOG account with this email address, which is already registered. You can sign in or reset your password.",
            "Reset password",
            "If this was not you, no action is needed."),
        [(AccountEmailKind.AlreadyRegistered, "el")] = new(
            "Απόπειρα εγγραφής με το email σας",
            "Έχετε ήδη λογαριασμό",
            "Κάποιος προσπάθησε να δημιουργήσει λογαριασμό DIALOG με αυτή τη διεύθυνση email, η οποία είναι ήδη εγγεγραμμένη. Μπορείτε να συνδεθείτε ή να επαναφέρετε τον κωδικό σας.",
            "Επαναφορά κωδικού",
            "Αν δεν ήσασταν εσείς, δεν χρειάζεται καμία ενέργεια."),
        [(AccountEmailKind.GuardianConsent, "en")] = new(
            "Please approve a DIALOG account for your child",
            "A child asked you to approve their account",
            "Someone under the digital consent age created a DIALOG account and named you as their parent or guardian. DIALOG helps people record glucose, meals and other diabetes information; it does not give medical advice. The account can be used only after you approve it. The link expires in 24 hours.",
            "Approve the account",
            "If you do not know about this account, ignore this email; it will stay inactive."),
        [(AccountEmailKind.GuardianConsent, "el")] = new(
            "Εγκρίνετε τον λογαριασμό DIALOG του παιδιού σας",
            "Ένα παιδί ζητά την έγκρισή σας",
            "Κάποιος κάτω από την ηλικία ψηφιακής συναίνεσης δημιούργησε λογαριασμό στο DIALOG και σας δήλωσε ως γονέα ή κηδεμόνα. Το DIALOG βοηθά στην καταγραφή γλυκόζης, γευμάτων και άλλων πληροφοριών για τον διαβήτη· δεν δίνει ιατρικές συμβουλές. Ο λογαριασμός μπορεί να χρησιμοποιηθεί μόνο αφού τον εγκρίνετε. Ο σύνδεσμος λήγει σε 24 ώρες.",
            "Έγκριση λογαριασμού",
            "Αν δεν γνωρίζετε αυτόν τον λογαριασμό, αγνοήστε το μήνυμα· θα παραμείνει ανενεργός."),
        [(AccountEmailKind.GuardianApproved, "en")] = new(
            "Your DIALOG account was approved",
            "You can now sign in",
            "Your parent or guardian approved your DIALOG account.",
            "Sign in",
            "If you did not expect this email, contact us."),
        [(AccountEmailKind.GuardianApproved, "el")] = new(
            "Ο λογαριασμός σας στο DIALOG εγκρίθηκε",
            "Μπορείτε πλέον να συνδεθείτε",
            "Ο γονέας ή κηδεμόνας σας ενέκρινε τον λογαριασμό σας στο DIALOG.",
            "Σύνδεση",
            "Αν δεν περιμένατε αυτό το μήνυμα, επικοινωνήστε μαζί μας."),
        [(AccountEmailKind.AccountDeleted, "en")] = new(
            "Your DIALOG account was deleted",
            "Account deleted",
            "Your DIALOG account and the health information stored in it have been deleted.",
            null,
            "If you did not request this, contact us immediately."),
        [(AccountEmailKind.AccountDeleted, "el")] = new(
            "Ο λογαριασμός σας στο DIALOG διαγράφηκε",
            "Ο λογαριασμός διαγράφηκε",
            "Ο λογαριασμός σας στο DIALOG και οι πληροφορίες υγείας που περιείχε έχουν διαγραφεί.",
            null,
            "Αν δεν το ζητήσατε εσείς, επικοινωνήστε μαζί μας αμέσως."),
        [(AccountEmailKind.Welcome, "en")] = new(
            "Welcome to DIALOG",
            "Your account is ready",
            "Your email address is confirmed. You can now sign in and start recording your readings, meals and preferences. DIALOG helps you keep track; it does not give medical advice.",
            "Sign in",
            "Questions? Reply through the contact form on our website."),
        [(AccountEmailKind.Welcome, "el")] = new(
            "Καλώς ήρθατε στο DIALOG",
            "Ο λογαριασμός σας είναι έτοιμος",
            "Η διεύθυνση email σας επιβεβαιώθηκε. Μπορείτε πλέον να συνδεθείτε και να καταγράφετε μετρήσεις, γεύματα και προτιμήσεις. Το DIALOG σας βοηθά να κρατάτε αρχείο· δεν παρέχει ιατρικές συμβουλές.",
            "Σύνδεση",
            "Απορίες; Γράψτε μας μέσω της φόρμας επικοινωνίας στην ιστοσελίδα μας."),
        [(AccountEmailKind.PasswordChanged, "en")] = new(
            "Your DIALOG password was changed",
            "Password changed",
            "The password of your DIALOG account was just changed. Other signed-in devices have been signed out.",
            "Reset password",
            "If you did not make this change, reset your password now and contact us."),
        [(AccountEmailKind.PasswordChanged, "el")] = new(
            "Ο κωδικός σας στο DIALOG άλλαξε",
            "Ο κωδικός άλλαξε",
            "Ο κωδικός πρόσβασης του λογαριασμού σας στο DIALOG μόλις άλλαξε. Οι άλλες συνδεδεμένες συσκευές αποσυνδέθηκαν.",
            "Επαναφορά κωδικού",
            "Αν δεν κάνατε εσείς αυτή την αλλαγή, επαναφέρετε τον κωδικό σας τώρα και επικοινωνήστε μαζί μας."),
        [(AccountEmailKind.MfaEnabled, "en")] = new(
            "Two-step verification is on",
            "Two-step verification enabled",
            "Two-step verification was turned on for your DIALOG account. Keep your recovery codes somewhere safe.",
            null,
            "If you did not make this change, reset your password and contact us immediately."),
        [(AccountEmailKind.MfaEnabled, "el")] = new(
            "Η επαλήθευση δύο βημάτων ενεργοποιήθηκε",
            "Επαλήθευση δύο βημάτων ενεργή",
            "Η επαλήθευση δύο βημάτων ενεργοποιήθηκε για τον λογαριασμό σας στο DIALOG. Φυλάξτε τους κωδικούς ανάκτησης σε ασφαλές σημείο.",
            null,
            "Αν δεν κάνατε εσείς αυτή την αλλαγή, επαναφέρετε τον κωδικό σας και επικοινωνήστε μαζί μας αμέσως."),
        [(AccountEmailKind.MfaDisabled, "en")] = new(
            "Two-step verification was turned off",
            "Two-step verification disabled",
            "Two-step verification was turned off for your DIALOG account. Your account is now protected by your password only.",
            "Reset password",
            "If you did not make this change, reset your password now and contact us."),
        [(AccountEmailKind.MfaDisabled, "el")] = new(
            "Η επαλήθευση δύο βημάτων απενεργοποιήθηκε",
            "Επαλήθευση δύο βημάτων ανενεργή",
            "Η επαλήθευση δύο βημάτων απενεργοποιήθηκε για τον λογαριασμό σας στο DIALOG. Ο λογαριασμός προστατεύεται πλέον μόνο από τον κωδικό σας.",
            "Επαναφορά κωδικού",
            "Αν δεν κάνατε εσείς αυτή την αλλαγή, επαναφέρετε τον κωδικό σας τώρα και επικοινωνήστε μαζί μας."),
    };

    public EmailMessage Compose(AccountEmailKind kind, string recipient, string language, Uri? link)
    {
        var lang = language == "el" ? "el" : "en";
        var t = Templates[(kind, lang)];

        var text = $"{t.Heading}\n\n{t.Body}\n\n" +
            (link is not null && t.Action is not null ? $"{t.Action}: {link}\n\n" : string.Empty) +
            $"{t.Footer}\n\n— DIALOG";

        var button = link is not null && t.Action is not null
            ? $"<p><a href=\"{WebUtility.HtmlEncode(link.ToString())}\" style=\"display:inline-block;background:#16324F;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600\">{WebUtility.HtmlEncode(t.Action)}</a></p>" +
              $"<p style=\"font-size:13px;color:#52606D\">{WebUtility.HtmlEncode(link.ToString())}</p>"
            : string.Empty;

        var html =
            $"<!doctype html><html lang=\"{lang}\"><body style=\"font-family:Inter,Segoe UI,Arial,sans-serif;color:#263746;background:#F4F7FA;padding:24px\">" +
            "<div style=\"max-width:560px;margin:auto;background:#ffffff;border:1px solid #D5DDE5;border-radius:12px;padding:28px\">" +
            $"<p style=\"font-weight:700;color:#16324F;font-size:18px;margin:0 0 16px\">DIALOG</p>" +
            $"<h1 style=\"font-size:22px;color:#16324F;margin:0 0 12px\">{WebUtility.HtmlEncode(t.Heading)}</h1>" +
            $"<p style=\"line-height:1.5\">{WebUtility.HtmlEncode(t.Body)}</p>{button}" +
            $"<p style=\"font-size:13px;color:#52606D;line-height:1.5\">{WebUtility.HtmlEncode(t.Footer)}</p>" +
            "</div></body></html>";

        return new EmailMessage(recipient, t.Subject, text, html);
    }
}
