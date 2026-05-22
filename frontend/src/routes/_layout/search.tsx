import {
  Badge,
  Box,
  Container,
  Heading,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  LinkBox,
  LinkOverlay,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import { Link, createFileRoute } from "@tanstack/react-router"
import { useEffect, useState } from "react"
import { FiBriefcase, FiSearch, FiUsers } from "react-icons/fi"

import { SearchService } from "../../client"

export const Route = createFileRoute("/_layout/search")({
  component: GlobalSearch,
})

function ResultBox({
  icon,
  label,
  title,
  subtitle,
  to,
}: {
  icon: typeof FiBriefcase
  label: string
  title: string
  subtitle?: string | null
  to: string
}) {
  return (
    <LinkBox borderWidth="1px" borderColor="ui.light" borderRadius="8px" p={4}>
      <Stack spacing={2}>
        <Badge alignSelf="flex-start" colorScheme="teal">
          <Icon as={icon} mr={1} />
          {label}
        </Badge>
        <LinkOverlay as={Link} to={to}>
          <Text fontWeight="semibold">{title}</Text>
        </LinkOverlay>
        {subtitle && <Text color="ui.dim">{subtitle}</Text>}
      </Stack>
    </LinkBox>
  )
}

function GlobalSearch() {
  const [query, setQuery] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedQuery(query.trim())
    }, 250)

    return () => window.clearTimeout(timeout)
  }, [query])

  const searchResults = useQuery({
    queryKey: ["globalSearch", debouncedQuery],
    queryFn: () => SearchService.globalSearch({ q: debouncedQuery, limit: 8 }),
    enabled: debouncedQuery.length > 0,
  })

  const items = searchResults.data?.items ?? []
  const users = searchResults.data?.users ?? []
  const hasResults = items.length > 0 || users.length > 0

  return (
    <Container maxW="full">
      <Box pt={12} m={4}>
        <Heading size="lg" textAlign={{ base: "center", md: "left" }}>
          Search
        </Heading>

        <InputGroup mt={8} maxW="xl">
          <InputLeftElement pointerEvents="none">
            <Icon as={FiSearch} color="ui.dim" />
          </InputLeftElement>
          <Input
            autoFocus
            type="search"
            value={query}
            placeholder="Search items and users"
            borderRadius="8px"
            onChange={(event) => setQuery(event.target.value)}
          />
        </InputGroup>

        {debouncedQuery && searchResults.isLoading && (
          <Text mt={6} color="ui.dim">
            Searching...
          </Text>
        )}

        {debouncedQuery && !searchResults.isLoading && !hasResults && (
          <Text mt={6} color="ui.dim">
            No results found.
          </Text>
        )}

        {hasResults && (
          <Stack mt={8} spacing={8}>
            {items.length > 0 && (
              <Box>
                <Heading size="sm" mb={4}>
                  Items
                </Heading>
                <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                  {items.map((item) => (
                    <ResultBox
                      key={item.id}
                      icon={FiBriefcase}
                      label="Item"
                      title={item.title}
                      subtitle={item.description}
                      to="/items"
                    />
                  ))}
                </SimpleGrid>
              </Box>
            )}

            {users.length > 0 && (
              <Box>
                <Heading size="sm" mb={4}>
                  Users
                </Heading>
                <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                  {users.map((user) => (
                    <ResultBox
                      key={user.id}
                      icon={FiUsers}
                      label="User"
                      title={user.full_name || user.email}
                      subtitle={user.email}
                      to="/admin"
                    />
                  ))}
                </SimpleGrid>
              </Box>
            )}
          </Stack>
        )}
      </Box>
    </Container>
  )
}
