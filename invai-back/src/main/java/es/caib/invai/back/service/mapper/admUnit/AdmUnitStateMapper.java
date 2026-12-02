package es.caib.invai.back.service.mapper.admUnit;

import es.caib.invai.back.interna.admUnit.DTO.AdmUnitStateOutputDTO;
import es.caib.invai.back.service.model.admUnit.AdmUnitState;
import org.mapstruct.Named;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.MessageSource;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.stereotype.Component;

import java.util.Objects;

/**
 * Turns the state code of a unit, as DIR3CAIB gives it, into the state object with the text of that state in the language
 * of the request ({@code Accept-Language}, Catalan by default).
 *
 * @since 1.0.8
 */
@Component
public class AdmUnitStateMapper {

    /** Source of the text of each state, in each language. */
    @Autowired
    private MessageSource messageSource;

    /**
     * Gives the state of a unit as the outbound object: its code and its text.
     *
     * @param code the state code, as stored
     * @return the code with its text in the language of the request (the code itself when it is not one this version
     * knows: DIR3CAIB may add states, and that must not break the listing); {@code null} when there is no code
     */
    @Named("state")
    public AdmUnitStateOutputDTO toDto(String code) {
        if (Objects.isNull(code)) {
            return null;
        }
        String name = AdmUnitState.fromCode(code)
                .map(state -> messageSource.getMessage(state.getMessageKey(), null, code, LocaleContextHolder.getLocale()))
                .orElse(code);
        return new AdmUnitStateOutputDTO(code, name);
    }
}
