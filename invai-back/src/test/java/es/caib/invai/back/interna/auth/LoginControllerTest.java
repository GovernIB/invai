package es.caib.invai.back.interna.auth;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

import java.io.IOException;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * Unit tests for {@link LoginController}, verifying that the public login entry point
 * issues the expected HTTP redirect to this deployment's own OAuth2/OIDC filter endpoint.
 */
class LoginControllerTest {

    private LoginController loginController;

    @BeforeEach
    void setUp() {
        loginController = new LoginController();
    }

    @Test
    void loginPath_isAuthLoginUnderTheContextRoot() throws NoSuchMethodException {
        // The context root of the module is already /invaiback/api: the login is /invaiback/api/auth/login,
        // not /invaiback/api/api/auth/login
        RequestMapping controller = LoginController.class.getAnnotation(RequestMapping.class);
        GetMapping login = LoginController.class
                .getMethod("redirectToSoffid", HttpServletRequest.class, HttpServletResponse.class)
                .getAnnotation(GetMapping.class);

        assertArrayEquals(new String[]{"auth"}, controller.value());
        assertArrayEquals(new String[]{"/login"}, login.value());
    }

    @Test
    void redirectToSoffid_sendsRedirectToOauth2AuthorizationEndpointUnderOwnContextPath() throws IOException {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setContextPath("/invaiback/api");
        MockHttpServletResponse response = new MockHttpServletResponse();

        loginController.redirectToSoffid(request, response);

        assertEquals("/invaiback/api/oauth2/authorization/soffid", response.getRedirectedUrl());
        assertEquals(302, response.getStatus());
    }
}
