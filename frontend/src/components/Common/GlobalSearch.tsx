import {
  Badge,
  Box,
  Flex,
  Input,
  InputGroup,
  InputLeftElement,
  Spinner,
  Text,
  useColorModeValue,
} from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { type FormEvent, useState } from "react"
import { FiSearch } from "react-icons/fi"

import { type SearchResultPublic, SearchService } from "../../client"

interface GlobalSearchProps {
  onSelect?: () => void
}

const GlobalSearch = ({ onSelect }: GlobalSearchProps) => {
  const [term, setTerm] = useState("")
  const navigate = useNavigate()
  const query = term.trim()
  const resultBg = useColorModeValue("white", "ui.darkSlate")
  const borderColor = useColorModeValue("gray.200", "gray.600")
  const hoverBg = useColorModeValue("gray.50", "gray.700")
  const inputBg = useColorModeValue("white", "gray.700")

  const { data, isFetching } = useQuery({
    queryKey: ["global-search", query],
    queryFn: () => SearchService.search({ q: query }),
    enabled: query.length >= 2,
  })

  const results = data?.data ?? []

  const openResult = (result: SearchResultPublic) => {
    setTerm("")
    onSelect?.()
    navigate({ to: result.path })
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const firstResult = results[0]
    if (firstResult) {
      openResult(firstResult)
    }
  }

  return (
    <Box as="form" onSubmit={handleSubmit} position="relative" px={2} pb={4}>
      <InputGroup size="sm">
        <InputLeftElement pointerEvents="none">
          {isFetching ? <Spinner size="xs" /> : <FiSearch />}
        </InputLeftElement>
        <Input
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Search"
          borderRadius="8px"
          bg={inputBg}
        />
      </InputGroup>

      {query.length >= 2 && (
        <Box
          position="absolute"
          top="38px"
          left={2}
          right={2}
          zIndex={10}
          bg={resultBg}
          border="1px solid"
          borderColor={borderColor}
          borderRadius="8px"
          boxShadow="lg"
          overflow="hidden"
        >
          {results.length > 0 ? (
            results.map((result) => (
              <Flex
                as="button"
                type="button"
                key={`${result.type}-${result.id}`}
                onClick={() => openResult(result)}
                w="full"
                textAlign="left"
                px={3}
                py={2}
                gap={2}
                align="center"
                _hover={{ bg: hoverBg }}
              >
                <Badge
                  colorScheme={result.type === "user" ? "purple" : "green"}
                >
                  {result.type}
                </Badge>
                <Box minW={0}>
                  <Text fontWeight="medium" noOfLines={1}>
                    {result.title}
                  </Text>
                  {result.subtitle && (
                    <Text fontSize="xs" color="ui.dim" noOfLines={1}>
                      {result.subtitle}
                    </Text>
                  )}
                </Box>
              </Flex>
            ))
          ) : (
            <Text px={3} py={2} fontSize="sm" color="ui.dim">
              No results
            </Text>
          )}
        </Box>
      )}
    </Box>
  )
}

export default GlobalSearch
