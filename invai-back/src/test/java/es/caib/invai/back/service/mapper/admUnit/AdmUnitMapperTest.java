package es.caib.invai.back.service.mapper.admUnit;

import es.caib.invai.back.interna.admUnit.DTO.AdmUnitOutputDTO;
import es.caib.invai.back.persistence.model.admUnit.AdmUnitEntity;
import es.caib.invai.back.service.model.admUnit.AdmUnit;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.context.support.ResourceBundleMessageSource;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Locale;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * Unit tests for {@link AdmUnitMapper}, with the implementation that MapStruct generates.
 */
class AdmUnitMapperTest {

    private final AdmUnitMapper mapper = new AdmUnitMapperImpl();

    AdmUnitMapperTest() {
        // the generated mapper gets the state texts from AdmUnitStateMapper, which Spring injects; here it is the real one
        AdmUnitStateMapper stateMapper = new AdmUnitStateMapper();
        ResourceBundleMessageSource messageSource = new ResourceBundleMessageSource();
        messageSource.setBasename("messages");
        messageSource.setDefaultEncoding("UTF-8");
        ReflectionTestUtils.setField(stateMapper, "messageSource", messageSource);
        ReflectionTestUtils.setField(mapper, "admUnitStateMapper", stateMapper);
    }

    @AfterEach
    void resetLocale() {
        LocaleContextHolder.resetLocaleContext();
    }

    private static AdmUnit model(String name, String nameCooficial) {
        AdmUnit admUnit = new AdmUnit();
        admUnit.setCode("A04019281");
        admUnit.setName(name);
        admUnit.setNameCooficial(nameCooficial);
        admUnit.setParentCode("A04032314");
        admUnit.setLevel(3);
        admUnit.setState("V");
        admUnit.setVersion(4);
        return admUnit;
    }

    @Test
    void toModel_copiesEveryFieldOfTheEntity() {
        AdmUnitEntity entity = new AdmUnitEntity();
        entity.setId(7L);
        entity.setCode("A04019281");
        entity.setName("Fundacion Bit");
        entity.setNameCooficial("Fundacio Bit");
        entity.setParentCode("A04032314");
        entity.setLevel(3);
        entity.setState("V");
        entity.setVersion(4);

        AdmUnit result = mapper.toModel(entity);

        assertEquals(7L, result.getId());
        assertEquals("A04019281", result.getCode());
        assertEquals("Fundacion Bit", result.getName());
        assertEquals("Fundacio Bit", result.getNameCooficial());
        assertEquals("A04032314", result.getParentCode());
        assertEquals(3, result.getLevel());
        assertEquals("V", result.getState());
        assertEquals(4, result.getVersion());
    }

    @Test
    void toResponse_showsTheCooficialNameWhenThereIsOne() {
        LocaleContextHolder.setLocale(Locale.forLanguageTag("ca"));
        AdmUnitOutputDTO result = mapper.toResponse(model("Fundacion Bit", "Fundacio Bit"));

        assertEquals("A04019281", result.getCode());
        assertEquals("Fundacio Bit", result.getName());
        assertEquals("A04032314", result.getParentCode());
        assertEquals(3, result.getLevel());
        assertEquals("V", result.getState().getCode());
        assertEquals("Vigent", result.getState().getName());
        assertEquals(4, result.getVersion());
    }

    @Test
    void toResponse_showsTheDenominationWhenThereIsNoCooficialName() {
        assertEquals("Fundacion Bit", mapper.toResponse(model("Fundacion Bit", null)).getName());
    }

    @Test
    void toResponse_givesTheTextOfTheStateInTheLanguageOfTheRequest() {
        LocaleContextHolder.setLocale(Locale.forLanguageTag("ca"));
        assertEquals("V", mapper.toResponse(model("Fundacion Bit", null)).getState().getCode());
        assertEquals("Vigent", mapper.toResponse(model("Fundacion Bit", null)).getState().getName());

        LocaleContextHolder.setLocale(Locale.forLanguageTag("es"));
        assertEquals("Vigente", mapper.toResponse(model("Fundacion Bit", null)).getState().getName());
    }

    @Test
    void toResponse_anUnknownStateKeepsItsCodeAsText() {
        AdmUnit unit = model("Fundacion Bit", null);
        unit.setState("X");

        assertEquals("X", mapper.toResponse(unit).getState().getCode());
        assertEquals("X", mapper.toResponse(unit).getState().getName());
    }

    @Test
    void toDetail_givesTheTextOfTheState() {
        LocaleContextHolder.setLocale(Locale.forLanguageTag("es"));
        AdmUnit unit = model("Fundacion Bit", null);
        unit.setState("E");

        assertEquals("E", mapper.toDetail(unit).getState().getCode());
        assertEquals("Extinguida", mapper.toDetail(unit).getState().getName());
    }
}
