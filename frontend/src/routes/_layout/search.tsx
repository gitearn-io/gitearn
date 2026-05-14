import {
  Badge,
  Box,
  Container,
  Heading,
  LinkBox,
  LinkOverlay,
  SkeletonText,
  Stack,
  Text,
} from "@chakra-ui/react"
import { useSuspenseQuery } from "@tanstack/react-query"
import { Link, createFileRoute } from "@tanstack/react-router"
import { Suspense } from "react"

import { SearchService } from "../../client"

type SearchParams = {
  q?: string
}

export const Route = createFileRoute("/_layout/search")({
  validateSearch: (search: Record<string, unknown>): SearchParams => ({
    q: typeof search.q === "string" ? search.q : "",
  }),
  component: Search,
})

const SearchResults = ({ query }: { query: string }) => {
  const { data: results } = useSuspenseQuery({
    queryKey: ["global-search", query],
    queryFn: () => SearchService.globalSearch({ q: query }),
  })

  if (!query) {
    return (
      <Text color="ui.dim">Enter a search term to find matching records.</Text>
    )
  }

  if (results.count === 0) {
    return <Text color="ui.dim">No results found for "{query}".</Text>
  }

  return (
    <Stack spacing={3}>
      <Text color="ui.dim">
        Showing {results.data.length} of {results.count} results for "{query}".
      </Text>
      {results.data.map((result) => (
        <LinkBox
          key={`${result.type}-${result.id}`}
          borderWidth="1px"
          borderRadius="lg"
          p={4}
        >
          <Badge textTransform="capitalize" mb={2}>
            {result.type}
          </Badge>
          <Heading size="sm">
            <LinkOverlay as={Link} to={result.url}>
              {result.title}
            </LinkOverlay>
          </Heading>
          {result.description && (
            <Text color="ui.dim" mt={2}>
              {result.description}
            </Text>
          )}
        </LinkBox>
      ))}
    </Stack>
  )
}

function Search() {
  const { q } = Route.useSearch()
  const query = q?.trim() ?? ""

  return (
    <Container maxW="full">
      <Box pt={12} pb={8}>
        <Heading size="lg" textAlign={{ base: "center", md: "left" }}>
          Search
        </Heading>
      </Box>
      <Suspense fallback={<SkeletonText noOfLines={4} />}>
        <SearchResults query={query} />
      </Suspense>
    </Container>
  )
}
