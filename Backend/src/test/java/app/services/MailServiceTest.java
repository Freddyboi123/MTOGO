package app.services;

import app.entities.DriverApplication;
import app.entities.RestaurantApplication;
import app.entities.User;
import app.enums.ApplicationStatus;
import app.enums.OrderStatus;
import com.icegreen.greenmail.util.GreenMail;
import com.icegreen.greenmail.util.ServerSetupTest;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MailServiceTest {

    private static final String LOGIN = "login@relay.test";
    private static final String PASSWORD = "secret";
    private static final String RECIPIENT = "customer@example.com";

    private GreenMail greenMail;
    private Map<String, String> config;

    @BeforeEach
    void setUp() {
        System.clearProperty(MailService.MAIL_DISABLED_PROPERTY);

        greenMail = new GreenMail(ServerSetupTest.SMTP.dynamicPort());
        greenMail.start();
        greenMail.setUser(LOGIN, LOGIN, PASSWORD);

        // Points MailService at the in-memory server. No STARTTLS, since GreenMail runs plain SMTP.
        config = new HashMap<>();
        config.put("DEPLOYED", "false");
        config.put("SMTP_HOST", "localhost");
        config.put("SMTP_PORT", String.valueOf(greenMail.getSmtp().getPort()));
        config.put("SMTP_STARTTLS", "false");
        config.put("SMTP_TIMEOUT", "5000");
        config.put("SMTP_USERNAME", LOGIN);
        config.put("SMTP_PASSWORD", PASSWORD);
    }

    @AfterEach
    void tearDown() {
        greenMail.stop();
        System.clearProperty(MailService.MAIL_DISABLED_PROPERTY);
    }

    private MailService mailService() {
        return new MailService(config::get);
    }

    private MimeMessage onlyReceivedMessage() {
        MimeMessage[] messages = greenMail.getReceivedMessages();
        assertEquals(1, messages.length);
        return messages[0];
    }

    private User user() {
        return User.builder()
                .firstname("Anna")
                .lastname("Jensen")
                .email(RECIPIENT)
                .verifyToken("verify-token-123")
                .resetToken("reset-token-456")
                .build();
    }

    // ________________________________________________________

    @Test
    void sendSkipsDeliveryWhenMailIsDisabled() {
        System.setProperty(MailService.MAIL_DISABLED_PROPERTY, "true");

        MailService.MailResult result = mailService().send(RECIPIENT, "Subject", "Body");

        assertTrue(result.sent());
        assertEquals(0, greenMail.getReceivedMessages().length);
    }

    // ________________________________________________________

    @Test
    void sendDeliversMailThroughSmtp() throws Exception {
        MailService.MailResult result = mailService().send(RECIPIENT, "Hello", "Body text");

        assertTrue(result.sent());
        MimeMessage message = onlyReceivedMessage();
        assertEquals(RECIPIENT, message.getAllRecipients()[0].toString());
        assertEquals("Hello", message.getSubject());
        assertTrue(message.getContent().toString().contains("Body text"));
    }

    // ________________________________________________________

    @Test
    void sendUsesSmtpFromAsSenderWhenSet() throws Exception {
        config.put("SMTP_FROM", "noreply@mtogo.test");

        mailService().send(RECIPIENT, "Subject", "Body");

        InternetAddress from = (InternetAddress) onlyReceivedMessage().getFrom()[0];
        assertEquals("noreply@mtogo.test", from.getAddress());
    }

    // ________________________________________________________

    @Test
    void sendFallsBackToUsernameAsSenderWithoutSmtpFrom() throws Exception {
        mailService().send(RECIPIENT, "Subject", "Body");

        InternetAddress from = (InternetAddress) onlyReceivedMessage().getFrom()[0];
        assertEquals(LOGIN, from.getAddress());
    }

    // ________________________________________________________

    @Test
    void sendUsesDefaultCompanyNameAsSenderName() throws Exception {
        mailService().send(RECIPIENT, "Subject", "Body");

        InternetAddress from = (InternetAddress) onlyReceivedMessage().getFrom()[0];
        assertEquals("MTOGO", from.getPersonal());
    }

    // ________________________________________________________

    @Test
    void sendFailsWithoutCredentials() {
        config.remove("SMTP_USERNAME");
        config.remove("SMTP_PASSWORD");

        MailService.MailResult result = mailService().send(RECIPIENT, "Subject", "Body");

        assertFalse(result.sent());
        assertTrue(result.message().contains("SMTP_USERNAME"));
        assertEquals(0, greenMail.getReceivedMessages().length);
    }

    // ________________________________________________________

    @Test
    void sendFailsWhenSmtpServerIsUnreachable() {
        greenMail.stop();

        MailService.MailResult result = mailService().send(RECIPIENT, "Subject", "Body");

        assertFalse(result.sent());
    }

    // ________________________________________________________

    @Test
    void verifyEmailLinksToLocalBackendWhenNotDeployed() throws Exception {
        config.put("PORT", "6969");

        MailService.MailResult result = mailService().sendVerifyEmail(user());

        assertTrue(result.sent());
        MimeMessage message = onlyReceivedMessage();
        assertEquals("MTOGO: Godkend bruger", message.getSubject());
        assertTrue(message.getContent().toString()
                .contains("http://localhost:6969/api/users/auth/verify?token=verify-token-123"));
    }

    // ________________________________________________________

    @Test
    void verifyEmailLinksToBackendUrlWhenDeployed() throws Exception {
        config.put("DEPLOYED", "true");
        config.put("BACKEND_URL", "https://api.mtogo.test/");
        config.put("COMPANY_NAME", "TestCo");

        mailService().sendVerifyEmail(user());

        MimeMessage message = onlyReceivedMessage();
        assertEquals("TestCo: Godkend bruger", message.getSubject());
        assertTrue(message.getContent().toString()
                .contains("https://api.mtogo.test/api/users/auth/verify?token=verify-token-123"));
    }

    // ________________________________________________________

    @Test
    void resetPasswordEmailFallsBackToLocalFrontendWhenNotDeployed() throws Exception {
        mailService().sendResetPasswordEmail(user());

        assertTrue(onlyReceivedMessage().getContent().toString()
                .contains("http://localhost:5173/reset-password?token=reset-token-456"));
    }

    // ________________________________________________________

    @Test
    void applicationStatusEmailIncludesRejectionReason() throws Exception {
        RestaurantApplication application = RestaurantApplication.builder()
                .restaurantName("Test Pizzeria")
                .status(ApplicationStatus.REJECTED)
                .adminMessage("CVR number is invalid")
                .applicant(user())
                .build();

        MailService.MailResult result = mailService().sendApplicationStatusEmail(application);

        assertTrue(result.sent());
        String body = onlyReceivedMessage().getContent().toString();
        assertTrue(body.contains("Test Pizzeria"));
        assertTrue(body.contains("CVR number is invalid"));
    }

    // ________________________________________________________

    @Test
    void applicationStatusEmailIsNotSentForPendingStatus() {
        RestaurantApplication application = RestaurantApplication.builder()
                .restaurantName("Test Pizzeria")
                .status(ApplicationStatus.PENDING)
                .applicant(user())
                .build();

        MailService.MailResult result = mailService().sendApplicationStatusEmail(application);

        assertFalse(result.sent());
        assertEquals(0, greenMail.getReceivedMessages().length);
    }

    // ________________________________________________________

    private DriverApplication driverApplication(ApplicationStatus status, String adminMessage) {
        return DriverApplication.builder()
                .status(status)
                .adminMessage(adminMessage)
                .applicant(user())
                .build();
    }

    // ________________________________________________________

    @Test
    void driverApplicationApprovedEmailTellsWhereTheDeliveryPageIs() throws Exception {
        MailService.MailResult result = mailService()
                .sendApplicationStatusEmail(driverApplication(ApplicationStatus.APPROVED, null));

        assertTrue(result.sent());
        String body = onlyReceivedMessage().getContent().toString();
        assertTrue(body.contains("Din ansøgning som chauffør er blevet godkendt"));
        assertTrue(body.contains("leveringsside"));
    }

    // ________________________________________________________

    @Test
    void driverApplicationRejectedEmailIncludesTheReason() throws Exception {
        MailService.MailResult result = mailService()
                .sendApplicationStatusEmail(driverApplication(ApplicationStatus.REJECTED, "Vehicle is not allowed"));

        assertTrue(result.sent());
        String body = onlyReceivedMessage().getContent().toString();
        assertTrue(body.contains("afvist"));
        assertTrue(body.contains("Vehicle is not allowed"));
    }

    // ________________________________________________________

    @Test
    void driverApplicationEmailContainsWhatTheAdminAskedFor() throws Exception {
        MailService.MailResult result = mailService()
                .sendApplicationStatusEmail(driverApplication(ApplicationStatus.MORE_INFORMATION_NEEDED, "Choose a region"));

        assertTrue(result.sent());
        String body = onlyReceivedMessage().getContent().toString();
        assertTrue(body.contains("Choose a region"));
        assertTrue(body.contains("ret din ansøgning"));
    }

    // ________________________________________________________

    @Test
    void driverApplicationEmailIsNotSentForPendingStatus() {
        MailService.MailResult result = mailService()
                .sendApplicationStatusEmail(driverApplication(ApplicationStatus.PENDING, null));

        assertFalse(result.sent());
        assertEquals(0, greenMail.getReceivedMessages().length);
    }

    // ________________________________________________________

    private MailService.DeliveryUpdate deliveryUpdate(OrderStatus status, LocalDateTime expectedDeliveryAt) {
        return new MailService.DeliveryUpdate(RECIPIENT, "Anna", "Jensen", "Test Pizza", "AB12CD34",
                "Testvej 1, 2100, København", status, expectedDeliveryAt);
    }

    // ________________________________________________________

    @Test
    void outForDeliveryEmailTellsTheCustomerTheOrderIsOnItsWay() throws Exception {
        MailService.MailResult result = mailService()
                .sendDeliveryUpdateEmail(deliveryUpdate(OrderStatus.OUT_FOR_DELIVERY, LocalDateTime.of(2026, 12, 2, 18, 45)));

        assertTrue(result.sent());
        MimeMessage message = onlyReceivedMessage();
        assertEquals(RECIPIENT, message.getAllRecipients()[0].toString());
        assertEquals("MTOGO: Din ordre er på vej / Your order is on its way", message.getSubject());
        String body = message.getContent().toString();
        assertTrue(body.contains("Hej Anna Jensen"));
        assertTrue(body.contains("hentet din ordre hos Test Pizza"));
        assertTrue(body.contains("Forventet levering omkring kl. 18:45"));
        assertTrue(body.contains("Ordrenummer: #AB12CD34"));
        assertTrue(body.contains("Leveringsadresse: Testvej 1, 2100, København"));
        assertTrue(body.contains("Hi Anna Jensen"));
        assertTrue(body.contains("picked up your order from Test Pizza"));
        assertTrue(body.contains("Expected delivery around 18:45"));
        assertTrue(body.contains("Order number: #AB12CD34"));
        assertTrue(body.contains("Delivery address: Testvej 1, 2100, København"));
        assertTrue(body.contains("http://localhost:5173/min-profil"));
    }

    // ________________________________________________________

    @Test
    void outForDeliveryEmailLeavesOutTheTimeWithoutAnEstimate() throws Exception {
        mailService().sendDeliveryUpdateEmail(deliveryUpdate(OrderStatus.OUT_FOR_DELIVERY, null));

        String body = onlyReceivedMessage().getContent().toString();
        assertTrue(body.contains("er nu på vej til dig"));
        assertTrue(body.contains("it is now on its way to you"));
        assertFalse(body.contains("Forventet levering"));
        assertFalse(body.contains("Expected delivery"));
    }

    // ________________________________________________________

    @Test
    void deliveredEmailTellsTheCustomerTheOrderHasArrived() throws Exception {
        MailService.MailResult result = mailService()
                .sendDeliveryUpdateEmail(deliveryUpdate(OrderStatus.DELIVERED, LocalDateTime.of(2026, 12, 2, 18, 45)));

        assertTrue(result.sent());
        MimeMessage message = onlyReceivedMessage();
        assertEquals("MTOGO: Din ordre er leveret / Your order has been delivered", message.getSubject());
        String body = message.getContent().toString();
        assertTrue(body.contains("Din ordre fra Test Pizza er nu leveret"));
        assertTrue(body.contains("Your order from Test Pizza has been delivered"));
        assertTrue(body.contains("#AB12CD34"));
        assertFalse(body.contains("Forventet levering"));
        assertFalse(body.contains("Expected delivery"));
    }

    // ________________________________________________________

    @Test
    void deliveryUpdateEmailIsNotSentForOtherStatuses() {
        MailService.MailResult result = mailService()
                .sendDeliveryUpdateEmail(deliveryUpdate(OrderStatus.PREPARING, null));

        assertFalse(result.sent());
        assertEquals(0, greenMail.getReceivedMessages().length);
    }
}
