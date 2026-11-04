package org.example.backend;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

/**
 * Base class for Spring Boot integration tests.
 * Configured with standalone clean-environment database isolation (H2 MySQL mode / Testcontainers).
 */
@SpringBootTest
@ActiveProfiles("test")
public abstract class AbstractIntegrationTest {
    protected final Logger log = LoggerFactory.getLogger(getClass());
}
