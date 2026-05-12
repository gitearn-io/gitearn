import {
  Badge,
  Box,
  Input,
  InputGroup,
  InputLeftElement,
  Spinner,
  Text,
  VStack,
  useColorModeValue,
} from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { useState } from "react"
import { FiSearch } from "react-icons/fi"

import { SearchService } from "../../client"

interface GlobalSearchProps {
  onSelect?: () => void
}

const GlobalSearch = ({ onSelect }: GlobalSearchProps) => {
  const [query, setQuery] = useState("")
  const trimmedQuery = query.trim()
  const resultBg = useColorModeValue("white", "ui.darkSlate")
  const resultBorder = useColorModeValue("gray.200", "gray.700")

  const { data, isFetching } = useQuery({
    queryKey: ["global-search", trimmedQuery],
    queryFn: () => SearchService.search({ q: trimmedQuery, limit: 8 }),
    enabled: trimmedQuery.length >= 2,
    staleTime: 30_000,
  })

  const results = data?.data ?? []

  return (
    <Box mb={4}>
      <InputGroup size="sm">
        <InputLeftElement pointerEvents="none">
          {isFetching ? <Spinner size="xs" /> : <FiSearch />}
        </InputLeftElement>
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search"
          borderRadius="8px"
          bg={resultBg}
        />
      </InputGroup>

      {trimmedQuery.length >= 2 && (
        <Box
          mt={2}
          border="1px solid"
          borderColor={resultBorder}
          borderRadius="8px"
          bg={resultBg}
          overflow="hidden"
        >
          {results.length === 0 && !isFetching ? (
            <Text color="ui.dim" fontSize="sm" px={3} py={2}>
              No results
            </Text>
          ) : (
            <VStack align="stretch" gap={0}>
              {results.map((result) => (
                <Box
                  as={Link}
                  key={`${result.type}-${result.id}`}
                  to={result.url}
                  px={3}
                  py={2}
                  _hover={{ bg: "ui.secondary" }}
                  onClick={() => {
                    setQuery("")
                    onSelect?.()
                  }}
                >
                  <Text fontSize="sm" fontWeight="semibold" noOfLines={1}>
                    {result.title}
                  </Text>
                  <Badge size="sm" textTransform="capitalize">
                    {result.type}
                  </Badge>
                  {result.description && (
                    <Text color="ui.dim" fontSize="xs" noOfLines={1}>
                      {result.description}
                    </Text>
                  )}
                </Box>
              ))}
            </VStack>
          )}
        </Box>
      )}
    </Box>
  )
}

export default GlobalSearch
