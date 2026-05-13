import {
  Alert,
  AlertIcon,
  Box,
  Container,
  Flex,
  Heading,
  Input,
  InputGroup,
  InputLeftElement,
  Spinner,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
} from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { FiSearch } from "react-icons/fi"

import { SearchService } from "../../client"

export const Route = createFileRoute("/_layout/search")({
  component: Search,
})

function Search() {
  const [query, setQuery] = useState("")
  const normalizedQuery = query.trim()
  const search = useQuery({
    queryKey: ["search", normalizedQuery],
    queryFn: () => SearchService.search({ q: normalizedQuery, limit: 20 }),
    enabled: normalizedQuery.length > 0,
  })

  const hasResults =
    (search.data?.items.length || 0) > 0 || (search.data?.users.length || 0) > 0

  return (
    <Container maxW="full">
      <Heading size="lg" textAlign={{ base: "center", md: "left" }} pt={12}>
        Search
      </Heading>

      <Box py={8}>
        <InputGroup maxW={{ base: "100%", md: "420px" }}>
          <InputLeftElement pointerEvents="none">
            <FiSearch />
          </InputLeftElement>
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search items and users"
            borderRadius="8px"
          />
        </InputGroup>
      </Box>

      {search.isFetching && (
        <Flex align="center" gap={3}>
          <Spinner size="sm" color="ui.main" />
          <Text>Searching...</Text>
        </Flex>
      )}

      {search.isError && (
        <Alert status="error">
          <AlertIcon />
          Search failed. Please try again.
        </Alert>
      )}

      {normalizedQuery && search.isSuccess && !hasResults && (
        <Text color="ui.dim">No results found.</Text>
      )}

      {search.data?.items.length ? (
        <Box mb={8}>
          <Heading size="md" mb={4}>
            Items
          </Heading>
          <TableContainer>
            <Table size={{ base: "sm", md: "md" }}>
              <Thead>
                <Tr>
                  <Th>ID</Th>
                  <Th>Title</Th>
                  <Th>Description</Th>
                </Tr>
              </Thead>
              <Tbody>
                {search.data.items.map((item) => (
                  <Tr key={item.id}>
                    <Td>{item.id}</Td>
                    <Td>{item.title}</Td>
                    <Td color={!item.description ? "ui.dim" : "inherit"}>
                      {item.description || "N/A"}
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </TableContainer>
        </Box>
      ) : null}

      {search.data?.users.length ? (
        <Box mb={8}>
          <Heading size="md" mb={4}>
            Users
          </Heading>
          <TableContainer>
            <Table size={{ base: "sm", md: "md" }}>
              <Thead>
                <Tr>
                  <Th>ID</Th>
                  <Th>Name</Th>
                  <Th>Email</Th>
                </Tr>
              </Thead>
              <Tbody>
                {search.data.users.map((user) => (
                  <Tr key={user.id}>
                    <Td>{user.id}</Td>
                    <Td color={!user.full_name ? "ui.dim" : "inherit"}>
                      {user.full_name || "N/A"}
                    </Td>
                    <Td>{user.email}</Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </TableContainer>
        </Box>
      ) : null}
    </Container>
  )
}
