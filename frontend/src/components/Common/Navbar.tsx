import {
  Badge,
  Box,
  Button,
  Flex,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  LinkBox,
  LinkOverlay,
  Spinner,
  Text,
  useDisclosure,
} from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { useState } from "react"
import { FaPlus, FaSearch } from "react-icons/fa"

import { SearchService } from "../../client"
import AddUser from "../Admin/AddUser"
import AddItem from "../Items/AddItem"

interface NavbarProps {
  type: string
}

const Navbar = ({ type }: NavbarProps) => {
  const addUserModal = useDisclosure()
  const addItemModal = useDisclosure()
  const [query, setQuery] = useState("")
  const trimmedQuery = query.trim()

  const { data: searchResults, isFetching } = useQuery({
    queryKey: ["global-search", trimmedQuery],
    queryFn: () => SearchService.search({ q: trimmedQuery }),
    enabled: trimmedQuery.length > 0,
  })

  return (
    <>
      <Flex py={8} gap={4} direction={{ base: "column", md: "row" }}>
        <Box position="relative" w={{ base: "100%", md: "sm" }}>
          <InputGroup>
            <InputLeftElement pointerEvents="none">
              <Icon as={FaSearch} color="ui.dim" />
            </InputLeftElement>
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search"
              fontSize={{ base: "sm", md: "inherit" }}
              borderRadius="8px"
            />
          </InputGroup>
          {trimmedQuery.length > 0 && (
            <Box
              position="absolute"
              zIndex={10}
              mt={2}
              w="100%"
              bg="white"
              borderWidth="1px"
              borderColor="gray.200"
              borderRadius="8px"
              boxShadow="lg"
              overflow="hidden"
            >
              {isFetching ? (
                <Flex align="center" gap={2} px={4} py={3}>
                  <Spinner size="sm" />
                  <Text fontSize="sm">Searching</Text>
                </Flex>
              ) : searchResults?.data.length ? (
                searchResults.data.map((result) => (
                  <LinkBox
                    key={`${result.type}-${result.id}`}
                    px={4}
                    py={3}
                    borderBottomWidth="1px"
                    borderColor="gray.100"
                    _hover={{ bg: "gray.50" }}
                  >
                    <Flex align="center" justify="space-between" gap={3}>
                      <Box minW={0}>
                        <LinkOverlay as={Link} to={result.url}>
                          <Text fontWeight="medium" noOfLines={1}>
                            {result.title}
                          </Text>
                        </LinkOverlay>
                        {result.description && (
                          <Text color="ui.dim" fontSize="sm" noOfLines={1}>
                            {result.description}
                          </Text>
                        )}
                      </Box>
                      <Badge>{result.type}</Badge>
                    </Flex>
                  </LinkBox>
                ))
              ) : (
                <Text color="ui.dim" fontSize="sm" px={4} py={3}>
                  No results
                </Text>
              )}
            </Box>
          )}
        </Box>
        <Button
          variant="primary"
          gap={1}
          fontSize={{ base: "sm", md: "inherit" }}
          onClick={type === "User" ? addUserModal.onOpen : addItemModal.onOpen}
        >
          <Icon as={FaPlus} /> Add {type}
        </Button>
        <AddUser isOpen={addUserModal.isOpen} onClose={addUserModal.onClose} />
        <AddItem isOpen={addItemModal.isOpen} onClose={addItemModal.onClose} />
      </Flex>
    </>
  )
}

export default Navbar
