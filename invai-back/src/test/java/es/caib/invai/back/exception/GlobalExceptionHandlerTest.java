package es.caib.invai.back.exception;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.MessageSource;
import org.springframework.core.MethodParameter;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.validation.BeanPropertyBindingResult;
import org.springframework.validation.BindingResult;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;

import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import jakarta.persistence.PersistenceException;
import java.sql.SQLException;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link GlobalExceptionHandler}, covering every {@code @ExceptionHandler}
 * method and its branching logic around raw text vs. translation-key style messages.
 */
@ExtendWith(MockitoExtension.class)
class GlobalExceptionHandlerTest {

    @Mock
    private MessageSource messageSource;

    @Mock
    private MethodParameter methodParameter;

    private GlobalExceptionHandler handler;

    @BeforeEach
    void setUp() {
        handler = new GlobalExceptionHandler();
        ReflectionTestUtils.setField(handler, "messageSource", messageSource);
        when(messageSource.getMessage(eq("validation.application.title"), any(), any(Locale.class)))
                .thenReturn("Validation Error");
    }

    private MethodArgumentNotValidException validationException(BindingResult bindingResult) {
        return new MethodArgumentNotValidException(methodParameter, bindingResult);
    }

    // --- handleValidationExceptions ---

    @Test
    void handleValidationExceptions_keyStyleMessage_resolvesTranslationKeyWithArguments() {
        BindingResult bindingResult = new BeanPropertyBindingResult(new Object(), "target");
        Object[] args = new Object[]{"foo"};
        bindingResult.reject("code", args, "{validation.application.name}");

        when(messageSource.getMessage(eq("validation.application.name"), eq(args), any(Locale.class)))
                .thenReturn("Name is required: foo");

        ResponseEntity<ValidationErrorResponse> response =
                handler.handleValidationExceptions(validationException(bindingResult));

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("Validation Error", response.getBody().getError());
        assertEquals("Name is required: foo", response.getBody().getMessage());
    }

    @Test
    void handleValidationExceptions_plainMessage_usesRawMessageDirectlyWithoutLookup() {
        BindingResult bindingResult = new BeanPropertyBindingResult(new Object(), "target");
        bindingResult.reject("code", null, "Plain text error");

        ResponseEntity<ValidationErrorResponse> response =
                handler.handleValidationExceptions(validationException(bindingResult));

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("Plain text error", response.getBody().getMessage());
        verify(messageSource, never()).getMessage(eq("Plain text error"), any(), any(Locale.class));
    }

    @Test
    void handleValidationExceptions_noErrors_fallsBackToUnresolvedDefaultKeyLiteral() {
        // No errors registered -> getAllErrors() is empty -> orElse default ObjectError is used.
        // NOTE: the default ObjectError's message ("validation.application.default") has no
        // surrounding braces, so the code's brace-detection branch treats it as a *raw message*
        // rather than a translation key, and it is never passed through messageSource. The
        // literal key string therefore leaks to the client untranslated (likely unintended).
        BindingResult bindingResult = new BeanPropertyBindingResult(new Object(), "target");

        ResponseEntity<ValidationErrorResponse> response =
                handler.handleValidationExceptions(validationException(bindingResult));

        assertNotNull(response.getBody());
        assertEquals("validation.application.default", response.getBody().getMessage());
        verify(messageSource, never()).getMessage(eq("validation.application.default"), any(), any(Locale.class));
    }

    // --- handleBusinessExceptions ---

    @Test
    void handleBusinessExceptions_nullMessage_resolvesDefaultKey() {
        when(messageSource.getMessage(eq("validation.application.default"), eq(null), any(Locale.class)))
                .thenReturn("Default business error");

        ResponseEntity<ValidationErrorResponse> response =
                handler.handleBusinessExceptions(new BusinessRuleException(null));

        assertNotNull(response.getBody());
        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals("Default business error", response.getBody().getMessage());
    }

    @Test
    void handleBusinessExceptions_keyStyleMessage_stripsBracesAndResolvesKey() {
        when(messageSource.getMessage(eq("exception.application.notfound"), eq(null), any(Locale.class)))
                .thenReturn("Application not found");

        ResponseEntity<ValidationErrorResponse> response =
                handler.handleBusinessExceptions(new BusinessRuleException("{exception.application.notfound}"));

        assertNotNull(response.getBody());
        assertEquals("Application not found", response.getBody().getMessage());
    }

    @Test
    void handleBusinessExceptions_plainMessage_isStillTreatedAsTranslationKey() {
        // Unlike handleValidationExceptions, handleBusinessExceptions hardcodes isKey=true
        // regardless of braces, so a plain (non-braced) message is still resolved as an i18n
        // key via messageSource - inconsistent with the validation handler's behavior.
        when(messageSource.getMessage(eq("plain.text.without.braces"), eq(null), any(Locale.class)))
                .thenReturn("Resolved message");

        ResponseEntity<ValidationErrorResponse> response =
                handler.handleBusinessExceptions(new BusinessRuleException("plain.text.without.braces"));

        assertNotNull(response.getBody());
        assertEquals("Resolved message", response.getBody().getMessage());
        verify(messageSource).getMessage(eq("plain.text.without.braces"), eq(null), any(Locale.class));
    }

    // --- handlePersistenceExceptions ---
    // The raw database error (schema/query internals, e.g. Oracle ORA- messages) must never reach
    // the client - only a generic, localized message. Whatever raw text was extracted from the
    // exception is exercised here only to confirm it is NOT what gets returned.

    @Test
    void handlePersistenceExceptions_sqlExceptionCause_neverLeaksRawDatabaseMessage() {
        when(messageSource.getMessage(eq("exception.persistence.generic"), eq(null), any(Locale.class)))
                .thenReturn("A generic, safe error message");
        SQLException sqlException = new SQLException("ORA-00001: unique constraint violated");
        PersistenceException ex = new PersistenceException("wrapper", sqlException);

        ResponseEntity<ValidationErrorResponse> response = handler.handlePersistenceExceptions(ex);

        assertNotNull(response.getBody());
        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals("A generic, safe error message", response.getBody().getMessage());
    }

    @Test
    void handlePersistenceExceptions_oraMessageWithoutSqlExceptionType_neverLeaksRawDatabaseMessage() {
        when(messageSource.getMessage(eq("exception.persistence.generic"), eq(null), any(Locale.class)))
                .thenReturn("A generic, safe error message");
        RuntimeException wrapped = new RuntimeException("Something ORA-12345: failure occurred");
        PersistenceException ex = new PersistenceException("wrapper", wrapped);

        ResponseEntity<ValidationErrorResponse> response = handler.handlePersistenceExceptions(ex);

        assertNotNull(response.getBody());
        assertEquals("A generic, safe error message", response.getBody().getMessage());
    }

    @Test
    void handlePersistenceExceptions_noMatchingCause_neverLeaksRawDatabaseMessage() {
        when(messageSource.getMessage(eq("exception.persistence.generic"), eq(null), any(Locale.class)))
                .thenReturn("A generic, safe error message");
        PersistenceException ex = new PersistenceException("top level persistence failure");

        ResponseEntity<ValidationErrorResponse> response = handler.handlePersistenceExceptions(ex);

        assertNotNull(response.getBody());
        assertEquals("A generic, safe error message", response.getBody().getMessage());
    }

    @Test
    void handlePersistenceExceptions_noMessageAndNoCause_neverLeaksRawDatabaseMessage() {
        when(messageSource.getMessage(eq("exception.persistence.generic"), eq(null), any(Locale.class)))
                .thenReturn("A generic, safe error message");
        PersistenceException ex = new PersistenceException((String) null);

        ResponseEntity<ValidationErrorResponse> response = handler.handlePersistenceExceptions(ex);

        assertNotNull(response.getBody());
        assertEquals("A generic, safe error message", response.getBody().getMessage());
    }

    // --- handleSoffidTimeoutExceptions ---

    @Test
    void handleSoffidTimeoutExceptions_returns504WithGenericMessage() {
        when(messageSource.getMessage(eq("exception.soffid.timeout"), eq(null), any(Locale.class)))
                .thenReturn("Soffid timed out");

        ResponseEntity<ValidationErrorResponse> response = handler.handleSoffidTimeoutExceptions();

        assertEquals(HttpStatus.GATEWAY_TIMEOUT, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("Validation Error", response.getBody().getError());
        assertEquals("Soffid timed out", response.getBody().getMessage());
    }

    // --- handleEmailSendExceptions ---

    @Test
    void handleEmailSendExceptions_returns502WithGenericMessage() {
        when(messageSource.getMessage(eq("exception.email.sendfailed"), eq(null), any(Locale.class)))
                .thenReturn("The e-mail could not be sent");

        ResponseEntity<ValidationErrorResponse> response = handler.handleEmailSendExceptions();

        assertEquals(HttpStatus.BAD_GATEWAY, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("Validation Error", response.getBody().getError());
        assertEquals("The e-mail could not be sent", response.getBody().getMessage());
    }

    // --- handleAccessDeniedExceptions ---

    @Test
    void handleAccessDeniedExceptions_returns403WithGenericMessage() {
        when(messageSource.getMessage(eq("exception.access.denied"), eq(null), any(Locale.class)))
                .thenReturn("Access denied");

        ResponseEntity<ValidationErrorResponse> response = handler.handleAccessDeniedExceptions();

        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("Validation Error", response.getBody().getError());
        assertEquals("Access denied", response.getBody().getMessage());
    }

    // --- handleResourceNotFoundExceptions ---

    @Test
    void handleResourceNotFoundExceptions_noResourceFoundException_returns404WithGenericMessage() {
        when(messageSource.getMessage(eq("exception.resource.notfound"), eq(null), any(Locale.class)))
                .thenReturn("Resource not found");
        NoResourceFoundException ex = new NoResourceFoundException(HttpMethod.GET, "interna/");

        ResponseEntity<ValidationErrorResponse> response = handler.handleResourceNotFoundExceptions(ex);

        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("Validation Error", response.getBody().getError());
        assertEquals("Resource not found", response.getBody().getMessage());
    }

    @Test
    void handleResourceNotFoundExceptions_noHandlerFoundException_returns404WithGenericMessage() {
        when(messageSource.getMessage(eq("exception.resource.notfound"), eq(null), any(Locale.class)))
                .thenReturn("Resource not found");
        NoHandlerFoundException ex = new NoHandlerFoundException("GET", "/unknown", null);

        ResponseEntity<ValidationErrorResponse> response = handler.handleResourceNotFoundExceptions(ex);

        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("Resource not found", response.getBody().getMessage());
    }

    // --- handleTypeMismatchExceptions ---

    @Test
    void handleTypeMismatchExceptions_namesTheOffendingParameter() {
        when(messageSource.getMessage(eq("exception.parameter.invalidformat"), eq(new Object[]{"id"}), any(Locale.class)))
                .thenReturn("Parameter 'id' has an invalid format");
        MethodArgumentTypeMismatchException ex =
                new MethodArgumentTypeMismatchException("abc", Long.class, "id", methodParameter, new NumberFormatException());

        ResponseEntity<ValidationErrorResponse> response = handler.handleTypeMismatchExceptions(ex);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("Parameter 'id' has an invalid format", response.getBody().getMessage());
    }

    // --- handleMissingParameterExceptions ---

    @Test
    void handleMissingParameterExceptions_namesTheMissingParameter() {
        when(messageSource.getMessage(eq("exception.parameter.missing"), eq(new Object[]{"admUnitCode"}), any(Locale.class)))
                .thenReturn("Missing required parameter 'admUnitCode'");
        MissingServletRequestParameterException ex =
                new MissingServletRequestParameterException("admUnitCode", "String");

        ResponseEntity<ValidationErrorResponse> response = handler.handleMissingParameterExceptions(ex);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("Missing required parameter 'admUnitCode'", response.getBody().getMessage());
    }

    // --- handleMalformedRequestBodyExceptions ---

    @Test
    void handleMalformedRequestBodyExceptions_neverLeaksRawParserError() {
        when(messageSource.getMessage(eq("exception.request.malformedbody"), eq(null), any(Locale.class)))
                .thenReturn("The request body is invalid");
        HttpMessageNotReadableException ex = new HttpMessageNotReadableException(
                "JSON parse error: leaking internal field names", (org.springframework.http.HttpInputMessage) null);

        ResponseEntity<ValidationErrorResponse> response = handler.handleMalformedRequestBodyExceptions(ex);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("The request body is invalid", response.getBody().getMessage());
    }

    // --- handleUnsupportedMediaTypeExceptions ---

    @Test
    void handleUnsupportedMediaTypeExceptions_returns415WithoutLeakingTheDetail() {
        when(messageSource.getMessage(eq("exception.request.unsupportedmediatype"), eq(null), any(Locale.class)))
                .thenReturn("The content type of the request is not supported");
        HttpMediaTypeNotSupportedException ex = new HttpMediaTypeNotSupportedException("Content-Type 'text/plain' is not supported");

        ResponseEntity<ValidationErrorResponse> response = handler.handleUnsupportedMediaTypeExceptions(ex);

        assertEquals(HttpStatus.UNSUPPORTED_MEDIA_TYPE, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("The content type of the request is not supported", response.getBody().getMessage());
    }

    // --- handleMethodNotAllowedExceptions ---

    @Test
    void handleMethodNotAllowedExceptions_returns405WithTheAllowedMethodsAndWithoutLeakingTheDetail() {
        when(messageSource.getMessage(eq("exception.request.methodnotallowed"), eq(null), any(Locale.class)))
                .thenReturn("The HTTP method of the request is not allowed");
        HttpRequestMethodNotSupportedException ex = new HttpRequestMethodNotSupportedException("GET", List.of("POST"));

        ResponseEntity<ValidationErrorResponse> response = handler.handleMethodNotAllowedExceptions(ex);

        assertEquals(HttpStatus.METHOD_NOT_ALLOWED, response.getStatusCode());
        assertEquals(Set.of(HttpMethod.POST), response.getHeaders().getAllow());
        assertNotNull(response.getBody());
        assertEquals("The HTTP method of the request is not allowed", response.getBody().getMessage());
    }

    @Test
    void handleMethodNotAllowedExceptions_withoutKnownMethods_stillReturns405WithoutAllowHeader() {
        when(messageSource.getMessage(eq("exception.request.methodnotallowed"), eq(null), any(Locale.class)))
                .thenReturn("The HTTP method of the request is not allowed");

        ResponseEntity<ValidationErrorResponse> response = handler.handleMethodNotAllowedExceptions(new HttpRequestMethodNotSupportedException("GET"));

        assertEquals(HttpStatus.METHOD_NOT_ALLOWED, response.getStatusCode());
        assertEquals(Set.of(), response.getHeaders().getAllow());
    }

    // --- handleUnexpectedExceptions (catch-all) ---

    @Test
    void handleUnexpectedExceptions_anyException_returns500WithGenericMessageNeverLeakingDetail() {
        when(messageSource.getMessage(eq("exception.unexpected.generic"), eq(null), any(Locale.class)))
                .thenReturn("An unexpected error occurred");
        NullPointerException ex = new NullPointerException("some internal field was null, leaking a stack detail");

        ResponseEntity<ValidationErrorResponse> response = handler.handleUnexpectedExceptions(ex);

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("Validation Error", response.getBody().getError());
        assertEquals("An unexpected error occurred", response.getBody().getMessage());
    }

    // --- handleMissingPartExceptions ---

    @Test
    void handleMissingPartExceptions_namesTheMissingPart() {
        when(messageSource.getMessage(eq("exception.parameter.missing"), eq(new Object[]{"file"}), any(Locale.class)))
                .thenReturn("Missing required parameter 'file'");

        ResponseEntity<ValidationErrorResponse> response =
                handler.handleMissingPartExceptions(new MissingServletRequestPartException("file"));

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("Missing required parameter 'file'", response.getBody().getMessage());
    }

    // --- handleMaxUploadSizeExceededExceptions ---

    @Test
    void handleMaxUploadSizeExceededExceptions_isABadRequestWithTheFileTooLargeMessage() {
        when(messageSource.getMessage(eq("exception.documentation.attachment.filetoolarge"), eq(null), any(Locale.class)))
                .thenReturn("The file exceeds the maximum size of 5 MB");

        ResponseEntity<ValidationErrorResponse> response = handler.handleMaxUploadSizeExceededExceptions();

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("The file exceeds the maximum size of 5 MB", response.getBody().getMessage());
    }
}
