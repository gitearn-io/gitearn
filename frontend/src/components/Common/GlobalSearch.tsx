import {
  Badge,
  Box,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  Link,
  List,
  ListItem,
  Spinner,
  Text,
} from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import { FaSearch } from "react-icons/fa"

import { SearchService } from "../../client"

const GlobalSearch = () => {
  const [query, setQuery] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedQuery(query.trim())
    }, 250)

    return () => window.clearTimeout(timeoutId)
  }, [query])

  const isSearchable = debouncedQuery.length >= 2
  const { data, isFetching } = useQuery({
    queryKey: ["globalSearch", debouncedQuery],
    queryFn: () => SearchService.globalSearch({ q: debouncedQuery, limit: 8 }),
    enabled: isSearchable,
  })

  const showResults = query.trim().length >= 2
  const results = data?.data ?? []

  return (
    <Box position="relative" w={{ base: "100%", md: "sm" }}>
      <InputGroup>
        <InputLeftElement pointerEvents="none">
          <Icon as={FaSearch} color="ui.dim" />
        </InputLeftElement>
        <Input
          type="search"
          placeholder="Search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          fontSize={{ base: "sm", md: "inherit" }}
          borderRadius="8px"
        />
      </InputGroup>

      {showResults && (
        <Box
          position="absolute"
          top="calc(100% + 8px)"
          left={0}
          right={0}
          bg="white"
          borderWidth="1px"
          borderColor="ui.light"
          borderRadius="8px"
          boxShadow="md"
          zIndex={10}
          overflow="hidden"
        >
          {isFetching ? (
            <Box p={4} textAlign="center">
              <Spinner size="sm" />
            </Box>
          ) : results.length > 0 ? (
            <List>
              {results.map((result) => (
                <ListItem key={`${result.resource_type}-${result.id}`}>
                  <Link
                    href={result.path}
                    display="block"
                    px={4}
                    py={3}
                    _hover={{ bg: "ui.light", textDecoration: "none" }}
                    onClick={() => setQuery("")}
                  >
                    <Badge mr={2} textTransform="capitalize">
                      {result.resource_type}
                    </Badge>
                    <Text as="span" fontWeight="medium">
                      {result.title}
                    </Text>
                    {result.description && (
                      <Text color="ui.dim" fontSize="sm" noOfLines={1}>
                        {result.description}
                      </Text>
                    )}
                  </Link>
                </ListItem>
              ))}
            </List>
          ) : (
            <Text color="ui.dim" px={4} py={3}>
              No results
            </Text>
          )}
        </Box>
      )}
    </Box>
  )
}

export default GlobalSearch
