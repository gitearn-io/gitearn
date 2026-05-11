import {
  Badge,
  Box,
  Container,
  Flex,
  Heading,
  Input,
  InputGroup,
  InputLeftElement,
  LinkBox,
  LinkOverlay,
  Spinner,
  Text,
  VStack,
} from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import { Link, createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { FaSearch } from "react-icons/fa"

import { SearchService } from "../../client"

export const Route = createFileRoute("/_layout/search")({
  component: Search,
})

function Search() {
  const [query, setQuery] = useState("")
  const trimmedQuery = query.trim()

  const { data, isFetching } = useQuery({
    queryKey: ["global-search", trimmedQuery],
    queryFn: () => SearchService.search({ q: trimmedQuery }),
    enabled: trimmedQuery.length > 0,
  })

  const results = data?.data ?? []

  return (
    <Container maxW="full">
      <Heading size="lg" textAlign={{ base: "center", md: "left" }} pt={12}>
        Global Search
      </Heading>

      <Box py={8}>
        <InputGroup maxW={{ base: "100%", md: "520px" }}>
          <InputLeftElement pointerEvents="none">
            <FaSearch color="gray" />
          </InputLeftElement>
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search items and users"
            borderRadius="8px"
          />
        </InputGroup>
      </Box>

      {isFetching && (
        <Flex align="center" gap={3} color="ui.dim">
          <Spinner size="sm" />
          <Text>Searching...</Text>
        </Flex>
      )}

      {!isFetching && trimmedQuery && results.length === 0 && (
        <Text color="ui.dim">No results found.</Text>
      )}

      {!trimmedQuery && (
        <Text color="ui.dim">
          Search across the records you have permission to view.
        </Text>
      )}

      <VStack align="stretch" spacing={3}>
        {results.map((result) => (
          <LinkBox
            key={`${result.type}-${result.id}`}
            p={4}
            borderWidth="1px"
            borderRadius="8px"
          >
            <Flex justify="space-between" gap={4}>
              <Box>
                <LinkOverlay as={Link} to={result.url}>
                  <Text fontWeight="bold">{result.title}</Text>
                </LinkOverlay>
                <Text color="ui.dim">
                  {result.description || "No description"}
                </Text>
              </Box>
              <Badge alignSelf="start" textTransform="capitalize">
                {result.type}
              </Badge>
            </Flex>
          </LinkBox>
        ))}
      </VStack>
    </Container>
  )
}
