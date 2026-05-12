import {
  Badge,
  Box,
  Input,
  InputGroup,
  InputLeftElement,
  List,
  ListItem,
  Spinner,
  Text,
  useColorModeValue,
} from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { useState } from "react"
import { FiSearch } from "react-icons/fi"

import { SearchService } from "../../client"

const GlobalSearch = () => {
  const [query, setQuery] = useState("")
  const trimmedQuery = query.trim()
  const shouldSearch = trimmedQuery.length >= 2
  const borderColor = useColorModeValue("gray.200", "gray.700")
  const bgColor = useColorModeValue("white", "ui.darkSlate")

  const { data, isFetching } = useQuery({
    queryKey: ["global-search", trimmedQuery],
    queryFn: () => SearchService.search({ query: trimmedQuery, limit: 8 }),
    enabled: shouldSearch,
  })

  const results = data?.data ?? []

  return (
    <Box
      position="fixed"
      top={4}
      right={{ base: 4, md: 16 }}
      zIndex={2}
      w={{ base: "calc(100% - 2rem)", md: "360px" }}
    >
      <InputGroup>
        <InputLeftElement pointerEvents="none">
          {isFetching ? (
            <Spinner size="sm" color="ui.dim" />
          ) : (
            <FiSearch color="var(--chakra-colors-ui-dim)" />
          )}
        </InputLeftElement>
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search"
          bg={bgColor}
          borderColor={borderColor}
          shadow="sm"
        />
      </InputGroup>

      {shouldSearch && (
        <List
          mt={2}
          bg={bgColor}
          border="1px solid"
          borderColor={borderColor}
          borderRadius="md"
          shadow="lg"
          overflow="hidden"
        >
          {results.length ? (
            results.map((result) => (
              <ListItem
                key={`${result.type}-${result.id}`}
                as={Link}
                to={result.url}
                display="block"
                p={3}
                _hover={{ bg: "ui.secondary" }}
                onClick={() => setQuery("")}
              >
                <Box display="flex" gap={2} alignItems="center">
                  <Text fontWeight="medium" noOfLines={1}>
                    {result.title}
                  </Text>
                  <Badge>{result.type}</Badge>
                </Box>
                {result.subtitle && (
                  <Text fontSize="sm" color="ui.dim" noOfLines={1}>
                    {result.subtitle}
                  </Text>
                )}
              </ListItem>
            ))
          ) : (
            <ListItem p={3}>
              <Text color="ui.dim">No results found</Text>
            </ListItem>
          )}
        </List>
      )}
    </Box>
  )
}

export default GlobalSearch
