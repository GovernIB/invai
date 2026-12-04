package es.caib.invai.back.persistence;

import jakarta.persistence.Entity;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.ClassPathScanningCandidateComponentProvider;
import org.springframework.core.type.filter.AnnotationTypeFilter;
import org.w3c.dom.Document;
import org.w3c.dom.NodeList;

import javax.xml.parsers.DocumentBuilderFactory;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.TreeSet;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Checks that the persistence unit {@code invaiDS} lists, one by one, every {@code @Entity} class of the
 * persistence model. {@code persistence.xml} has to name them (the unit is not scanned), and an entity that
 * is missing from it only fails when the application is deployed, because the tests do not use a database.
 */
class PersistenceUnitEntitiesTest {

    private static final String MODEL_PACKAGE = "es.caib.invai.back.persistence.model";

    private static Set<String> entityClasses() {
        ClassPathScanningCandidateComponentProvider scanner = new ClassPathScanningCandidateComponentProvider(false);
        scanner.addIncludeFilter(new AnnotationTypeFilter(Entity.class));
        Set<String> entities = new TreeSet<>();
        scanner.findCandidateComponents(MODEL_PACKAGE).forEach(definition -> entities.add(definition.getBeanClassName()));
        return entities;
    }

    private static List<String> listedClasses() throws Exception {
        try (InputStream persistenceXml = PersistenceUnitEntitiesTest.class.getResourceAsStream("/META-INF/persistence.xml")) {
            assertNotNull(persistenceXml, "META-INF/persistence.xml is not on the classpath");
            Document document = DocumentBuilderFactory.newInstance().newDocumentBuilder().parse(persistenceXml);
            NodeList classes = document.getElementsByTagName("class");
            List<String> listed = new ArrayList<>();
            for (int i = 0; i < classes.getLength(); i++) {
                listed.add(classes.item(i).getTextContent().trim());
            }
            return listed;
        }
    }

    @Test
    void everyEntityOfThePersistenceModelIsListedInThePersistenceUnit() throws Exception {
        Set<String> entities = entityClasses();
        assertTrue(entities.size() > 100, "entities found: " + entities.size());

        Set<String> missing = new TreeSet<>(entities);
        missing.removeAll(new HashSet<>(listedClasses()));

        assertEquals(Set.of(), missing, "entities missing from persistence.xml (add a <class> entry for each)");
    }

    @Test
    void everyClassOfThePersistenceUnitIsAnEntityWithoutDuplicates() throws Exception {
        List<String> listed = listedClasses();
        Set<String> entities = entityClasses();

        Set<String> notEntities = new TreeSet<>(listed);
        notEntities.removeAll(entities);
        Set<String> duplicated = new TreeSet<>();
        Set<String> seen = new HashSet<>();
        listed.stream().filter(Objects::nonNull).forEach(name -> {
            if (!seen.add(name)) {
                duplicated.add(name);
            }
        });

        assertEquals(Set.of(), notEntities, "classes of persistence.xml that are not entities of the persistence model");
        assertEquals(Set.of(), duplicated, "classes listed more than once in persistence.xml");
    }
}
