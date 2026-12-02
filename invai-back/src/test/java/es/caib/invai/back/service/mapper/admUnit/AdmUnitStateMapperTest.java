package es.caib.invai.back.service.mapper.admUnit;

import es.caib.invai.back.service.model.admUnit.AdmUnitState;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.context.support.ResourceBundleMessageSource;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Locale;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

/**
 * Unit tests for {@link AdmUnitStateMapper}, with the real {@code messages} bundles: they also check that
 * every state has its text in both languages.
 */
class AdmUnitStateMapperTest {

    private final AdmUnitStateMapper mapper = new AdmUnitStateMapper();

    AdmUnitStateMapperTest() {
        ResourceBundleMessageSource messageSource = new ResourceBundleMessageSource();
        messageSource.setBasename("messages");
        messageSource.setDefaultEncoding("UTF-8");
        ReflectionTestUtils.setField(mapper, "messageSource", messageSource);
    }

    @AfterEach
    void resetLocale() {
        LocaleContextHolder.resetLocaleContext();
    }

    @Test
    void toDto_inCatalan() {
        LocaleContextHolder.setLocale(Locale.forLanguageTag("ca"));

        assertEquals("Vigent", mapper.toDto("V").getName());
        assertEquals("Extingida", mapper.toDto("E").getName());
        assertEquals("Anul·lada", mapper.toDto("A").getName());
        assertEquals("Transitòria", mapper.toDto("T").getName());
    }

    @Test
    void toDto_inSpanish() {
        LocaleContextHolder.setLocale(Locale.forLanguageTag("es"));

        assertEquals("Vigente", mapper.toDto("V").getName());
        assertEquals("Extinguida", mapper.toDto("E").getName());
        assertEquals("Anulada", mapper.toDto("A").getName());
        assertEquals("Transitoria", mapper.toDto("T").getName());
    }

    @Test
    void toDto_everyStateHasAText() {
        for (String language : new String[]{"ca", "es"}) {
            LocaleContextHolder.setLocale(Locale.forLanguageTag(language));
            for (AdmUnitState state : AdmUnitState.values()) {
                assertNotEquals(state.getCode(), mapper.toDto(state.getCode()).getName(), state.getMessageKey() + " in " + language);
            }
        }
    }

    @Test
    void toDto_keepsTheCodeNextToItsText() {
        LocaleContextHolder.setLocale(Locale.forLanguageTag("es"));

        assertEquals("E", mapper.toDto("E").getCode());
        assertEquals("Extinguida", mapper.toDto("E").getName());
    }

    @Test
    void toDto_unknownCodeIsReturnedAsItIs() {
        LocaleContextHolder.setLocale(Locale.forLanguageTag("es"));

        assertEquals("X", mapper.toDto("X").getCode());
        assertEquals("X", mapper.toDto("X").getName());
    }

    @Test
    void toDto_noCodeGivesNoState() {
        assertNull(mapper.toDto(null));
    }
}
